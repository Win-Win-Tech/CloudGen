/**
 * Permanent outreach suppression list.
 * An address that has already received outreach is never selected again.
 * History is recovered from Postgres when available and from the sales mailbox,
 * because the in-memory database does not survive between daily runs.
 */

import tls from "node:tls";
import { sql } from "@/lib/db";
import { smartPatrolPricingSubject } from "@/lib/emailSubject";
import { dailyDigestRecipients, dailyEmailCc, sendSimpleEmail } from "@/lib/mail";
import { site } from "@/lib/site";

const LEDGER_MARK = "OUTREACH_SENT_LEDGER";

const DIGEST_SUBJECT =
  /daily report|outreach ledger|SEO daily|social daily|CRM follow-ups|campaign|ANPR campaign/i;

/** Addresses confirmed as already emailed by the daily outreach agent. */
export const OUTREACH_ALREADY_SENT = [
  "bdindia.in.apac@sodexo.com",
  "corporatesales@sisindia.com",
  "info@peregrine-security.com",
  "sales@ipfchennai.com",
  "sales@s3fm.co.in",
];

export function normalizeOutreachEmail(email: string) {
  return email.trim().toLowerCase();
}

function ownAddress(email: string) {
  const addr = normalizeOutreachEmail(email);
  return (
    addr.endsWith("@cloudgentechnologies.com") ||
    addr === site.email.toLowerCase() ||
    addr === site.founderEmail.toLowerCase()
  );
}

function addEmail(target: Set<string>, email: string) {
  const addr = normalizeOutreachEmail(email);
  if (!addr.includes("@") || ownAddress(addr)) return;
  target.add(addr);
}

function extractEmails(text: string) {
  return text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
}

async function loadDatabaseHistory(sent: Set<string>) {
  const rows = await sql<{ email: string }>(
    `SELECT DISTINCT lower(email) AS email
     FROM outreach_sends
     WHERE status = 'sent'`,
  ).catch(() => [] as Array<{ email: string }>);
  for (const row of rows) addEmail(sent, row.email);

  const contacted = await sql<{ email: string }>(
    `SELECT lower(email) AS email
     FROM outreach_prospects
     WHERE last_contacted_at IS NOT NULL`,
  ).catch(() => [] as Array<{ email: string }>);
  for (const row of contacted) addEmail(sent, row.email);
}

function imapHost() {
  const configured = process.env.IMAP_HOST?.trim();
  if (configured) return configured;
  const smtp = process.env.SMTP_HOST?.trim() || "";
  if (smtp.startsWith("smtp.")) return `imap.${smtp.slice("smtp.".length)}`;
  return "imap.hostinger.com";
}

function smtpLogin() {
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS?.trim() || "";
  const angle = user.match(/<\s*([^>]+@[^>]+)\s*>/);
  return {
    user: (angle?.[1] || user).trim(),
    pass,
  };
}

class ImapClient {
  private socket: tls.TLSSocket;
  private buffer = "";
  private tag = 0;
  private waiters: Array<{
    tag: string;
    resolve: (value: string) => void;
    reject: (error: Error) => void;
  }> = [];

  constructor(socket: tls.TLSSocket) {
    this.socket = socket;
    socket.setEncoding("utf8");
    socket.on("data", (chunk: string) => {
      this.buffer += chunk;
      this.flush();
    });
    socket.on("error", (error) => {
      for (const waiter of this.waiters) waiter.reject(error);
      this.waiters = [];
    });
  }

  private flush() {
    const waiter = this.waiters[0];
    if (!waiter) return;
    const done = new RegExp(`(?:^|\\r\\n)${waiter.tag} (OK|NO|BAD)`, "i");
    if (!done.test(this.buffer)) return;
    const payload = this.buffer;
    this.buffer = "";
    this.waiters.shift();
    if (new RegExp(`${waiter.tag} OK`, "i").test(payload)) waiter.resolve(payload);
    else waiter.reject(new Error(`IMAP command failed`));
    this.flush();
  }

  command(command: string) {
    const tag = `A${++this.tag}`;
    return new Promise<string>((resolve, reject) => {
      this.waiters.push({ tag, resolve, reject });
      this.socket.write(`${tag} ${command}\r\n`);
      this.flush();
    });
  }

  greeting() {
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("IMAP greeting timeout")), 12_000);
      const check = () => {
        if (!this.buffer.includes("\r\n")) return;
        clearTimeout(timer);
        this.buffer = "";
        this.socket.off("data", check);
        resolve();
      };
      this.socket.on("data", check);
      check();
    });
  }

  end() {
    this.socket.end();
  }
}

function connectImap(host: string) {
  return new Promise<tls.TLSSocket>((resolve, reject) => {
    const socket = tls.connect(
      { host, port: 993, servername: host, timeout: 12_000 },
      () => resolve(socket),
    );
    socket.on("error", reject);
    socket.on("timeout", () => {
      socket.destroy();
      reject(new Error("IMAP connection timeout"));
    });
  });
}

function quoteImap(value: string) {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

async function fetchMailboxText(client: ImapClient, mailbox: string) {
  await client.command(`SELECT ${quoteImap(mailbox)}`);
  const search = await client.command("SEARCH ALL");
  const ids = (search.match(/\* SEARCH([^\r\n]*)/i)?.[1] || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(-220);
  if (!ids.length) return "";
  return client.command(
    `FETCH ${ids.join(",")} (INTERNALDATE BODY.PEEK[HEADER.FIELDS (TO CC SUBJECT DATE)] BODY.PEEK[TEXT]<0.3000>)`,
  );
}

function istDateKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function unfoldHeader(header: string) {
  return header.replace(/\r?\n[ \t]+/g, " ");
}

function decodeMimeWords(value: string) {
  return value.replace(
    /=\?([^?]+)\?([bqBQ])\?([^?]*)\?=/g,
    (_all, _charset, encoding: string, text: string) => {
      try {
        if (encoding.toLowerCase() === "b") {
          return Buffer.from(text, "base64").toString("utf8");
        }
        const bytes = text
          .replace(/_/g, " ")
          .replace(/=([0-9A-F]{2})/gi, (_m, hex: string) =>
            String.fromCharCode(parseInt(hex, 16)),
          );
        return Buffer.from(bytes, "latin1").toString("utf8");
      } catch {
        return text;
      }
    },
  );
}

function parseInternalDate(raw: string) {
  const match = raw.match(
    /(\d{1,2})-([A-Za-z]{3})-(\d{4}) (\d{2}):(\d{2}):(\d{2}) ([+-]\d{4})/,
  );
  if (!match) return null;
  const months: Record<string, string> = {
    Jan: "01",
    Feb: "02",
    Mar: "03",
    Apr: "04",
    May: "05",
    Jun: "06",
    Jul: "07",
    Aug: "08",
    Sep: "09",
    Oct: "10",
    Nov: "11",
    Dec: "12",
  };
  const month = months[match[2]];
  if (!month) return null;
  const zone = `${match[7].slice(0, 3)}:${match[7].slice(3)}`;
  const parsed = new Date(
    `${match[3]}-${month}-${match[1].padStart(2, "0")}T${match[4]}:${match[5]}:${match[6]}${zone}`,
  );
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export type MailboxTodayDebug = {
  boxes: Array<{ box: string; blocks: number; outreach: number; today: number }>;
  sampleDates: string[];
  sampleSubjects: string[];
  samples?: Array<Record<string, string | number | boolean>>;
};

const todayDebug: MailboxTodayDebug = {
  boxes: [],
  sampleDates: [],
  sampleSubjects: [],
  samples: [],
};

function collectTodayOutreach(
  today: Set<string>,
  payload: string,
  todayKey: string,
  box: string,
) {
  const parts = payload.split(/(?=\* \d+ FETCH )/i);
  const blocks = parts.length > 1 ? parts : payload.split(/BODY\[HEADER\.FIELDS/i).slice(1);
  const stat = { box, blocks: blocks.length, outreach: 0, today: 0 };
  for (const block of blocks) {
    const header = unfoldHeader(block.slice(0, 3_500));
    const subject = decodeMimeWords(
      header.match(/^Subject:\s*(.+)$/im)?.[1]?.trim() || "",
    );
    const body = block.slice(0, 6_000);
    const outreachSubject =
      /smartpatrol/i.test(subject) && /free demo/i.test(subject);
    const outreachBody = /Unsubscribe from outreach emails|Unsubscribe:/i.test(body);
    if (!outreachSubject && !outreachBody) continue;
    if (DIGEST_SUBJECT.test(subject)) continue;
    stat.outreach += 1;
    const dateRaw = header.match(/^Date:\s*(.+)$/im)?.[1]?.trim() || "";
    const internalRaw = block.match(/INTERNALDATE "([^"]+)"/i)?.[1] || "";
    const parsed =
      (dateRaw ? new Date(dateRaw) : null) ||
      (internalRaw ? parseInternalDate(internalRaw) : null);
    if (todayDebug.sampleDates.length < 8) {
      todayDebug.sampleDates.push(`${dateRaw || "-"} | ${internalRaw || "-"}`);
      todayDebug.sampleSubjects.push(subject.slice(0, 80) || "(no subject)");
    }
    const when =
      parsed && !Number.isNaN(parsed.getTime())
        ? parsed
        : internalRaw
          ? parseInternalDate(internalRaw)
          : null;
    if (!when || Number.isNaN(when.getTime())) continue;
    if (istDateKey(when) !== todayKey) continue;
    const toLine = header.match(/^To:\s*(.+)$/im)?.[1] || "";
    const ccLine = header.match(/^Cc:\s*(.+)$/im)?.[1] || "";
    let added = false;
    for (const email of extractEmails(`${toLine} ${ccLine}`)) {
      const addr = normalizeOutreachEmail(email);
      if (!addr.includes("@") || ownAddress(addr)) continue;
      today.add(addr);
      added = true;
    }
    if (added) stat.today += 1;
  }
  todayDebug.boxes.push(stat);
}

export function outreachTodayDebug() {
  return todayDebug;
}

function collectFromMailbox(sent: Set<string>, payload: string) {
  if (payload.includes(LEDGER_MARK)) {
    const chunks = payload.split(LEDGER_MARK).slice(1);
    for (const chunk of chunks) {
      const block = chunk.split("--LEDGER-END--")[0] || chunk.slice(0, 20_000);
      for (const email of extractEmails(block)) addEmail(sent, email);
    }
  }

  const reports = payload.split(/INITIAL OUTREACH/i).slice(1);
  for (const report of reports) {
    const section = report.split(/FOLLOW-UP EMAILS/i)[0] || report.slice(0, 8_000);
    for (const email of extractEmails(section)) addEmail(sent, email);
  }

  const headerBlocks = payload.split(/BODY\[HEADER\.FIELDS/i).slice(1);
  for (const block of headerBlocks) {
    const header = block.slice(0, 1_500);
    if (!/free demo|outreach|SmartPatrol/i.test(header)) continue;
    const toLine = header.match(/^To:\s*(.+)$/im)?.[1] || "";
    for (const email of extractEmails(toLine)) addEmail(sent, email);
  }
}

async function readMailboxHistory(sent: Set<string>, today: Set<string>) {
  const { user, pass } = smtpLogin();
  let client: ImapClient | undefined;
  try {
    const socket = await connectImap(imapHost());
    client = new ImapClient(socket);
    await client.greeting();
    await client.command(`LOGIN ${quoteImap(user)} ${quoteImap(pass)}`);
    const boxes = ["INBOX", "INBOX.Sent", "Sent", "INBOX.Sent Messages"];
    let readAny = false;
    const todayKey = istDateKey(new Date());
    todayDebug.boxes = [];
    todayDebug.sampleDates = [];
    todayDebug.sampleSubjects = [];
    todayDebug.samples = [];
    for (const box of boxes) {
      try {
        const payload = await fetchMailboxText(client, box);
        collectFromMailbox(sent, payload);
        collectTodayOutreach(today, payload, todayKey, box);
        if ((todayDebug.samples?.length || 0) < 6) {
          const subjects = [...payload.matchAll(/^Subject:\s*(.+)$/gim)]
            .slice(-4)
            .map((match) => {
              const raw = match[1].trim();
              const decoded = decodeMimeWords(unfoldHeader(raw));
              return `${decoded.slice(0, 70)} | match=${/smartpatrol/i.test(decoded) && /free demo/i.test(decoded)}`;
            });
          todayDebug.samples?.push({
            box,
            length: payload.length,
            smartPatrol: /smartpatrol/i.test(payload),
            freeDemo: /free demo/i.test(payload),
            unsubscribe: /unsubscribe/i.test(payload),
            ledger: payload.includes(LEDGER_MARK),
            base64: /base64/i.test(payload),
            quotedPrintable: /quoted-printable/i.test(payload),
            subjects: subjects.join(" || "),
          });
        }
        readAny = true;
      } catch {
        // Folder may not exist on this mailbox.
      }
    }
    await client.command("LOGOUT").catch(() => undefined);
    client.end();
    if (!readAny) {
      return {
        sent,
        today,
        mailboxRead: false,
        mailboxRequired: true,
        todayCountKnown: false,
        error: "Sales mailbox history could not be read",
      };
    }
    return {
      sent,
      today,
      mailboxRead: true,
      mailboxRequired: true,
      todayCountKnown: true,
      error: undefined,
    };
  } catch (error) {
    client?.end();
    return {
      sent,
      today,
      mailboxRead: false,
      mailboxRequired: true,
      todayCountKnown: false,
      error: error instanceof Error ? error.message : "Sales mailbox history could not be read",
    };
  }
}

export async function loadOutreachSentLedger() {
  const sent = new Set<string>();
  const today = new Set<string>();
  for (const email of OUTREACH_ALREADY_SENT) addEmail(sent, email);
  await loadDatabaseHistory(sent);

  const todayRows = await sql<{ email: string }>(
    `SELECT DISTINCT lower(email) AS email
     FROM outreach_sends
     WHERE status = 'sent'
       AND created_at >= date_trunc('day', NOW() AT TIME ZONE 'Asia/Kolkata')`,
  ).catch(() => [] as Array<{ email: string }>);
  for (const row of todayRows) {
    const addr = normalizeOutreachEmail(row.email);
    if (addr.includes("@") && !ownAddress(addr)) today.add(addr);
  }

  const { user, pass } = smtpLogin();
  const canReadMailbox = Boolean(user && pass && process.env.SMTP_HOST?.trim());
  if (!canReadMailbox) {
    return {
      sent,
      today,
      mailboxRead: false,
      mailboxRequired: false,
      todayCountKnown: true,
      error: undefined as string | undefined,
    };
  }

  return Promise.race([
    readMailboxHistory(sent, today),
    new Promise<{
      sent: Set<string>;
      today: Set<string>;
      mailboxRead: boolean;
      mailboxRequired: boolean;
      todayCountKnown: boolean;
      error: string | undefined;
    }>((resolve) => {
      setTimeout(() => {
        resolve({
          sent,
          today,
          mailboxRead: false,
          mailboxRequired: true,
          todayCountKnown: false,
          error: "Sales mailbox history read timed out",
        });
      }, 20_000);
    }),
  ]).then((result) => ({
    ...result,
    todayCountKnown: result.mailboxRead,
  }));
}

export async function saveOutreachSentLedger(
  sent: Set<string>,
  opts?: { notify?: boolean },
) {
  const emails = [...sent].sort();
  const text = [
    LEDGER_MARK,
    "Addresses that have already received SmartPatrol outreach.",
    "The daily agent must not email these addresses again.",
    "",
    ...emails,
    "--LEDGER-END--",
  ].join("\n");
  const html = `<pre>${text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")}</pre>`;
  if (opts?.notify !== false) {
    await sendSimpleEmail({
      to: dailyDigestRecipients(),
      cc: dailyEmailCc(),
      subject: smartPatrolPricingSubject("outreach ledger"),
      text,
      html,
      priority: "bulk",
      kind: "outreach-ledger",
    }).catch(() => undefined);
  }

  for (const email of emails) {
    await sql(
      `INSERT INTO outreach_sends (
        id, email, segment_key, subject, status, kind, step_key
      )
      SELECT $1, $2, 'ledger', 'already sent', 'sent', 'initial', 'ledger'
      WHERE NOT EXISTS (
        SELECT 1 FROM outreach_sends
        WHERE lower(email) = $2 AND status = 'sent'
      )`,
      [crypto.randomUUID(), email],
    ).catch(() => undefined);
  }
}

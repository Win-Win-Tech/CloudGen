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
    .slice(-60);
  if (!ids.length) return "";
  return client.command(
    `FETCH ${ids.join(",")} (BODY.PEEK[HEADER.FIELDS (TO CC SUBJECT)] BODY.PEEK[TEXT]<0.3000>)`,
  );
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

async function readMailboxHistory(sent: Set<string>) {
  const { user, pass } = smtpLogin();
  let client: ImapClient | undefined;
  try {
    const socket = await connectImap(imapHost());
    client = new ImapClient(socket);
    await client.greeting();
    await client.command(`LOGIN ${quoteImap(user)} ${quoteImap(pass)}`);
    const boxes = ["INBOX", "INBOX.Sent", "Sent", "INBOX.Sent Messages"];
    let readAny = false;
    for (const box of boxes) {
      try {
        const payload = await fetchMailboxText(client, box);
        collectFromMailbox(sent, payload);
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
        mailboxRead: false,
        mailboxRequired: true,
        error: "Sales mailbox history could not be read",
      };
    }
    return { sent, mailboxRead: true, mailboxRequired: true, error: undefined };
  } catch (error) {
    client?.end();
    return {
      sent,
      mailboxRead: false,
      mailboxRequired: true,
      error: error instanceof Error ? error.message : "Sales mailbox history could not be read",
    };
  }
}

export async function loadOutreachSentLedger() {
  const sent = new Set<string>();
  for (const email of OUTREACH_ALREADY_SENT) addEmail(sent, email);
  await loadDatabaseHistory(sent);

  const { user, pass } = smtpLogin();
  const canReadMailbox = Boolean(user && pass && process.env.SMTP_HOST?.trim());
  if (!canReadMailbox) {
    return {
      sent,
      mailboxRead: false,
      mailboxRequired: false,
      error: undefined as string | undefined,
    };
  }

  return Promise.race([
    readMailboxHistory(sent),
    new Promise<{
      sent: Set<string>;
      mailboxRead: boolean;
      mailboxRequired: boolean;
      error: string | undefined;
    }>((resolve) => {
      setTimeout(() => {
        resolve({
          sent,
          mailboxRead: false,
          mailboxRequired: true,
          error: "Sales mailbox history read timed out",
        });
      }, 15_000);
    }),
  ]);
}

export async function saveOutreachSentLedger(sent: Set<string>) {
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
  await sendSimpleEmail({
    to: dailyDigestRecipients(),
    cc: dailyEmailCc(),
    subject: smartPatrolPricingSubject("outreach ledger"),
    text,
    html,
  }).catch(() => undefined);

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

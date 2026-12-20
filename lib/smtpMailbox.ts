/**
 * Count recent outbound mail from the sales Sent folder.
 * Used when Vercel has no DATABASE_URL, because the in-memory database
 * cannot remember yesterday's Hostinger send total.
 */

import tls from "node:tls";

const SENT_BOXES = ["INBOX.Sent", "Sent", "INBOX.Sent Messages"];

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
    else waiter.reject(new Error("IMAP command failed"));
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

function imapSinceDate(date: Date) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${date.getUTCDate()}-${months[date.getUTCMonth()]}-${date.getUTCFullYear()}`;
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

export function recipientCountFromHeaders(payload: string, sinceMs: number) {
  const blocks = payload.split(/\* \d+ FETCH/i).slice(1);
  let count = 0;
  for (const block of blocks) {
    const sentAt = parseInternalDate(block);
    if (sentAt && sentAt.getTime() < sinceMs) continue;
    const header = block.replace(/\r?\n[ \t]+/g, " ");
    const fields = ["To", "Cc", "Bcc"]
      .map((name) => header.match(new RegExp(`^${name}:\\s*(.+)$`, "im"))?.[1] || "")
      .join(" ");
    const emails = fields.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
    count += Math.max(1, emails.length);
  }
  return count;
}

let cached: { at: number; count: number | null } | undefined;

function searchIds(payload: string) {
  return (payload.match(/\* SEARCH([^\r\n]*)/i)?.[1] || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function decodeQuotedPrintable(value: string) {
  return value
    .replace(/=\r?\n/g, "")
    .replace(/=([0-9A-F]{2})/gi, (_match, hex: string) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
}

function outreachSentFromReport(payload: string) {
  const text = decodeQuotedPrintable(payload);
  const declared = Number(text.match(/Initial outreach sent:\s*(\d+)/i)?.[1] || "");
  return Number.isFinite(declared) ? declared : 0;
}

async function countBox(client: ImapClient, box: string, since: Date) {
  try {
    await client.command(`SELECT ${quoteImap(box)}`);
  } catch {
    return null;
  }
  const ids = searchIds(await client.command(`SEARCH SINCE ${imapSinceDate(since)}`));
  if (!ids.length) return { recipients: 0, outreachCopies: 0 };
  const payload = await client.command(
    `FETCH ${ids.slice(-120).join(",")} (INTERNALDATE BODY.PEEK[HEADER.FIELDS (FROM TO CC BCC SUBJECT DATE)])`,
  );
  return {
    recipients: recipientCountFromHeaders(
      box === "INBOX" ? outboundInboxBlocks(payload) : payload,
      since.getTime(),
    ),
    outreachCopies: box === "INBOX" ? outreachCopyCount(payload, since.getTime()) : 0,
  };
}

function outboundInboxBlocks(payload: string) {
  return payload
    .split(/\* \d+ FETCH/i)
    .slice(1)
    .filter((block) => /sales@cloudgentechnologies\.com/i.test(block))
    .map((block) => `* 1 FETCH${block}`)
    .join("");
}

function outreachCopyCount(payload: string, sinceMs: number) {
  let count = 0;
  for (const block of payload.split(/\* \d+ FETCH/i).slice(1)) {
    const header = block.replace(/\r?\n[ \t]+/g, " ");
    const subject = header.match(/^Subject:\s*(.+)$/im)?.[1] || "";
    if (!/smartpatrol/i.test(subject) || !/free[_ ]demo/i.test(subject)) continue;
    if (/daily report|outreach ledger|SEO daily|social daily/i.test(subject)) continue;
    const to = header.match(/^To:\s*(.+)$/im)?.[1] || "";
    if (/sales@cloudgentechnologies\.com/i.test(to)) continue;
    const sentAt = parseInternalDate(block);
    if (sentAt && sentAt.getTime() < sinceMs) continue;
    count += 1;
  }
  return count;
}

async function readSentCount(since: Date) {
  const { user, pass } = smtpLogin();
  if (!user || !pass) return null;

  const socket = await connectImap(imapHost());
  const client = new ImapClient(socket);
  try {
    await client.greeting();
    await client.command(`LOGIN ${quoteImap(user)} ${quoteImap(pass)}`);
    let total = 0;
    let outreachCopies = 0;
    let readAny = false;
    for (const box of SENT_BOXES) {
      const count = await countBox(client, box, since);
      if (count == null) continue;
      total += count.recipients;
      readAny = true;
      break;
    }
    const inboxCount = await countBox(client, "INBOX", since);
    if (inboxCount != null) {
      total += inboxCount.recipients;
      outreachCopies = inboxCount.outreachCopies;
      readAny = true;
      try {
        await client.command(`SELECT ${quoteImap("INBOX")}`);
        const reportIds = searchIds(await client.command('SEARCH SUBJECT "daily report"'));
        const latest = reportIds.slice(-1);
        if (latest.length) {
          const report = await client.command(
            `FETCH ${latest[0]} (BODY.PEEK[TEXT]<0.4000>)`,
          );
          const reported = outreachSentFromReport(report);
          // Customer-only SMTP sends are not always copied into Sent or INBOX.
          if (reported > outreachCopies) total += reported - outreachCopies;
        }
      } catch {
        // The raw mailbox count still protects the Hostinger cap when the report is missing.
      }
    }
    await client.command("LOGOUT").catch(() => undefined);
    return readAny ? total : null;
  } finally {
    client.end();
  }
}

/** Recipients sent in the last 24 hours, or null when the Sent folder cannot be read. */
export async function countMailboxSendsLastDay() {
  if (cached && Date.now() - cached.at < 45_000) return cached.count;
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  try {
    const count = await Promise.race([
      readSentCount(since),
      new Promise<null>((resolve) => {
        setTimeout(() => resolve(null), 25_000);
      }),
    ]);
    cached = { at: Date.now(), count };
    return count;
  } catch {
    cached = { at: Date.now(), count: null };
    return null;
  }
}

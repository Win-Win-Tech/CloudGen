import { createServer } from "node:http";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";
import pg from "pg";
import {
  dailyLimit,
  escapeHtml,
  followupCopy,
  inboundNurtureCopy,
  isDisposable,
  istDateKey,
  normalizeEmail,
  outreachCopy,
  scoreLead,
  segmentForDay,
  signatureHtml,
  solutionInterest,
  unsubscribeToken,
  validEmail,
  verifyUnsubscribeToken,
} from "./logic.mjs";
import {
  emailWhatsAppDigest,
  extractAudience,
  handleInbound,
  migrateWhatsApp,
  processDueFollowups as processDueWhatsAppFollowups,
  processDueReminders,
  scheduleDemoReminders,
  sendAudienceIntroductions,
  verifyWhatsAppWebhook,
  whatsappStatus,
} from "./whatsapp.mjs";
import {
  aiVideoStatus,
  emailAiVideoDigest,
  migrateAiVideo,
  pollAiVideoJobs,
  serveAiVideoFile,
  startAiVideoJob,
} from "./aiVideo.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(readFileSync(join(here, "data/prospects.json"), "utf8"));
const PORT = Number(process.env.PORT || 8787);
const INTERNAL = process.env.LEADS_INTERNAL_TOKEN || "";
const WEBHOOK_SECRET = process.env.N8N_WEBHOOK_SECRET || "";
const UNSUB_SECRET = process.env.UNSUBSCRIBE_SECRET || WEBHOOK_SECRET || "cloudgen-unsub";
const PUBLIC_BASE = (process.env.N8N_PUBLIC_URL || "http://127.0.0.1:5678").replace(/\/$/, "");

const memory = {
  leads: [],
  events: [],
  prospects: [],
  sends: [],
  followups: [],
  unsubscribed: new Set(),
  reports: [],
};

let pool = null;

function useMemory() {
  return process.env.LEADS_STORE === "memory" || !process.env.DATABASE_URL;
}

async function db() {
  if (useMemory()) return null;
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

async function migrate() {
  const client = await db();
  if (!client) return;
  await client.query(`
    CREATE TABLE IF NOT EXISTS cg_leads (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      full_name TEXT,
      phone TEXT,
      organization TEXT,
      interest TEXT,
      message TEXT,
      sites TEXT,
      kind TEXT,
      source TEXT,
      score INT,
      band TEXT,
      tags TEXT,
      status TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS cg_leads_email_idx ON cg_leads (email);
    CREATE TABLE IF NOT EXISTS cg_lead_events (
      id TEXT PRIMARY KEY,
      lead_id TEXT,
      email TEXT,
      kind TEXT,
      detail TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cg_prospects (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT,
      title TEXT,
      organization TEXT,
      company_type TEXT,
      industry TEXT,
      region TEXT,
      country TEXT,
      website TEXT,
      pain TEXT,
      angle TEXT,
      status TEXT,
      source TEXT,
      last_contacted_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cg_sends (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      kind TEXT,
      subject TEXT,
      status TEXT,
      error TEXT,
      recipient_count INT NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE cg_sends ADD COLUMN IF NOT EXISTS recipient_count INT NOT NULL DEFAULT 1;
    CREATE TABLE IF NOT EXISTS cg_smtp_state (
      id TEXT PRIMARY KEY,
      paused_until TIMESTAMPTZ
    );
    INSERT INTO cg_smtp_state (id, paused_until)
    VALUES ('default', NULL)
    ON CONFLICT (id) DO NOTHING;
    CREATE TABLE IF NOT EXISTS cg_generation_batches (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cg_followups (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      audience TEXT,
      step TEXT,
      due_at TIMESTAMPTZ NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      sent_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cg_unsubscribes (
      email TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cg_reports (
      id TEXT PRIMARY KEY,
      subject TEXT,
      body TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
}

function authorized(req) {
  const header = req.headers.authorization || "";
  return INTERNAL && safeEqual(header, `Bearer ${INTERNAL}`);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 200_000) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({ raw });
      }
    });
    req.on("error", reject);
  });
}

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  res.end(payload);
}

function unwrap(payload) {
  if (payload && typeof payload === "object" && payload.body && typeof payload.body === "object") {
    return { body: payload.body, headers: payload.headers || {} };
  }
  return { body: payload || {}, headers: payload?.headers || {} };
}

function headerValue(headers, name) {
  const key = Object.keys(headers || {}).find((item) => item.toLowerCase() === name);
  return key ? String(headers[key] || "") : "";
}

function webhookAllowed(payload, headers) {
  if (!WEBHOOK_SECRET) return true;
  const provided =
    headerValue(headers, "x-cloudgen-webhook-secret") ||
    headerValue(payload.headers || {}, "x-cloudgen-webhook-secret") ||
    payload.webhookSecret ||
    "";
  return safeEqual(provided, WEBHOOK_SECRET);
}

function prospectId(email) {
  return createHash("sha256").update(`prospect:${normalizeEmail(email)}`).digest("hex").slice(0, 24);
}

function unsubUrl(email) {
  const token = unsubscribeToken(email, UNSUB_SECRET);
  return `${PUBLIC_BASE}/webhook/cloudgen-unsubscribe?email=${encodeURIComponent(email)}&token=${token}`;
}

function mailReady() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function transporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || "true") !== "false",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function ccList(to) {
  const raw = process.env.DAILY_EMAIL_CC || "sales@cloudgentechnologies.com";
  return raw
    .split(/[,;]+/)
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item && item !== String(to).toLowerCase());
}

async function recordSend(row) {
  const client = await db();
  if (!client) {
    memory.sends.push({ ...row, created_at: new Date().toISOString() });
    return;
  }
  await client.query(
    `INSERT INTO cg_sends (id, email, kind, subject, status, error, recipient_count) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [row.id, row.email, row.kind, row.subject, row.status, row.error || null, row.recipientCount || 1],
  );
}

/** n8n's own slice. The counter sees only n8n sends, so this stays below the shared 90. */
function smtpDailyLimit() {
  const raw = Number(process.env.SMTP_DAILY_LIMIT || "48");
  if (!Number.isFinite(raw) || raw < 1) return 48;
  return Math.min(50, Math.floor(raw));
}

function smtpReserve() {
  const raw = Number(process.env.SMTP_RESERVE_TRANSACTIONAL || "8");
  if (!Number.isFinite(raw) || raw < 0) return 8;
  return Math.min(smtpDailyLimit(), Math.floor(raw));
}

/** Shared sales@ operating ceiling. Hostinger itself is about 100/day. */
function mailboxCeiling() {
  const raw = Number(process.env.SMTP_MAILBOX_CEILING || "90");
  if (!Number.isFinite(raw) || raw < 1) return 90;
  return Math.min(90, Math.floor(raw));
}

function mailboxBulkCeiling() {
  return Math.max(0, mailboxCeiling() - 12);
}

function generatedDailyLimit() {
  const raw = Number(process.env.N8N_GENERATED_DAILY_LIMIT || "15");
  if (!Number.isFinite(raw) || raw < 0) return 15;
  return Math.min(15, Math.floor(raw));
}

function followupDailyLimit() {
  const raw = Number(process.env.N8N_FOLLOWUP_DAILY_LIMIT || "5");
  if (!Number.isFinite(raw) || raw < 0) return 5;
  return Math.min(5, Math.floor(raw));
}

let mailboxCache = { at: 0, count: null, outreachToday: new Set() };

function envelopeAddresses(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String(item?.address || "").trim().toLowerCase())
    .filter((item) => item.includes("@"));
}

function salesMailboxAddress() {
  return String(process.env.SMTP_USER || "sales@cloudgentechnologies.com")
    .trim()
    .toLowerCase();
}

async function readSharedMailbox() {
  if (Date.now() - mailboxCache.at < 45_000 && mailboxCache.checked) return mailboxCache;
  const empty = { at: Date.now(), checked: true, count: null, outreachToday: new Set() };
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS || process.env.IMAP_ENABLED === "false") {
    mailboxCache = empty;
    return mailboxCache;
  }
  try {
    const { ImapFlow } = await import("imapflow");
    const client = new ImapFlow({
      host: process.env.IMAP_HOST || "imap.hostinger.com",
      port: Number(process.env.IMAP_PORT || 993),
      secure: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      logger: false,
    });
    const since = new Date(Date.now() - 36 * 60 * 60 * 1000);
    const windowStart = Date.now() - 24 * 60 * 60 * 1000;
    const today = istDateKey();
    const sales = salesMailboxAddress();
    const seen = new Set();
    const outreachToday = new Set();
    let count = 0;
    let readAny = false;
    let sentRead = false;
    await client.connect();
    try {
      for (const box of ["INBOX.Sent", "Sent", "INBOX.Sent Messages", "INBOX"]) {
        if (box !== "INBOX" && sentRead) continue;
        let lock;
        try {
          lock = await client.getMailboxLock(box);
        } catch {
          continue;
        }
        try {
          readAny = true;
          if (box !== "INBOX") sentRead = true;
          const uids = await client.search({ since }, { uid: true });
          const recent = (uids || []).slice(-150);
          if (!recent.length) continue;
          for await (const msg of client.fetch(recent, { uid: true, envelope: true, internalDate: true }, { uid: true })) {
            const when = msg.internalDate ? new Date(msg.internalDate).getTime() : 0;
            if (when && when < windowStart) continue;
            const from = envelopeAddresses(msg.envelope?.from);
            if (box === "INBOX" && !from.includes(sales)) continue;
            const id = msg.envelope?.messageId || `${box}:${msg.uid}`;
            const recipients = [
              ...new Set([
                ...envelopeAddresses(msg.envelope?.to),
                ...envelopeAddresses(msg.envelope?.cc),
                ...envelopeAddresses(msg.envelope?.bcc),
              ]),
            ];
            if (!seen.has(id)) {
              seen.add(id);
              count += Math.max(1, recipients.length);
            }
            const subject = String(msg.envelope?.subject || "");
            const sentAt = when ? new Date(when) : new Date();
            if (
              /smartpatrol/i.test(subject) &&
              /free demo/i.test(subject) &&
              istDateKey(sentAt) === today
            ) {
              for (const addr of envelopeAddresses(msg.envelope?.to)) {
                if (addr !== sales) outreachToday.add(addr);
              }
            }
          }
        } finally {
          lock.release();
        }
      }
    } finally {
      await client.logout().catch(() => null);
    }
    mailboxCache = {
      at: Date.now(),
      checked: true,
      count: readAny ? count : null,
      outreachToday,
    };
    return mailboxCache;
  } catch {
    mailboxCache = empty;
    return mailboxCache;
  }
}

async function sentKindToday(kind) {
  const today = istDateKey();
  const client = await db();
  const rows = client
    ? (
        await client.query(
          `SELECT created_at FROM cg_sends WHERE kind = $1 AND status = 'sent'`,
          [kind],
        )
      ).rows
    : memory.sends.filter((item) => item.kind === kind && item.status === "sent");
  return rows.filter((item) => istDateKey(new Date(item.created_at)) === today).length;
}

async function smtpPaused() {
  const client = await db();
  if (!client) return false;
  const result = await client.query(
    `SELECT paused_until FROM cg_smtp_state WHERE id = 'default'`,
  );
  const until = result.rows[0]?.paused_until ? new Date(result.rows[0].paused_until).getTime() : 0;
  return until > Date.now();
}

async function markSmtpPaused() {
  const client = await db();
  if (!client) return;
  await client.query(
    `INSERT INTO cg_smtp_state (id, paused_until)
     VALUES ('default', NOW() + INTERVAL '24 hours')
     ON CONFLICT (id) DO UPDATE SET paused_until = EXCLUDED.paused_until`,
  );
}

async function smtpSentTodayCount() {
  const client = await db();
  if (!client) {
    const since = Date.now() - 24 * 60 * 60 * 1000;
    return memory.sends
      .filter((row) => row.status === "sent" && new Date(row.created_at).getTime() >= since)
      .reduce((sum, row) => sum + (row.recipientCount || 1), 0);
  }
  const result = await client.query(
    `SELECT COALESCE(SUM(COALESCE(recipient_count, 1)), 0)::int AS count FROM cg_sends
     WHERE status = 'sent'
       AND created_at >= NOW() - INTERVAL '24 hours'`,
  );
  return result.rows[0]?.count || 0;
}

async function deliver({ to, subject, text, html, kind, cc }) {
  const id = randomUUID();
  if (!mailReady()) {
    await recordSend({ id, email: to, kind, subject, status: "queued", error: "SMTP is not configured" });
    return { sent: false, queued: true };
  }
  const bulkKinds = new Set(["outreach", "followup", "nurture"]);
  const isBulk = bulkKinds.has(String(kind || ""));
  const useCc = cc === true;
  const recipientCount = 1 + (useCc ? ccList(to).length : 0);
  let sentToday = 0;
  try {
    sentToday = await smtpSentTodayCount();
  } catch {
    if (isBulk) {
      await recordSend({
        id,
        email: to,
        kind,
        subject,
        status: "queued",
        error: "SMTP send log could not be read",
        recipientCount,
      });
      return { sent: false, queued: true, error: "SMTP send log could not be read" };
    }
  }
  const limit = smtpDailyLimit();
  const reserve = smtpReserve();
  const paused = isBulk ? await smtpPaused().catch(() => false) : false;
  const mailbox = await readSharedMailbox().catch(() => ({ count: null }));
  const mailboxCount = mailbox.count;
  const mailboxLimit = isBulk ? mailboxBulkCeiling() : mailboxCeiling();
  if (
    paused ||
    sentToday + recipientCount > limit ||
    (isBulk && sentToday + recipientCount > Math.max(0, limit - reserve)) ||
    (mailboxCount != null && mailboxCount + recipientCount > mailboxLimit)
  ) {
    await recordSend({
      id,
      email: to,
      kind,
      subject,
      status: "queued",
      error: `SMTP daily limit (${sentToday}/${limit}, mailbox ${mailboxCount ?? "unread"}/${mailboxLimit})`,
      recipientCount,
    });
    return { sent: false, queued: true, error: "SMTP daily limit reached" };
  }
  try {
    // CC sales@ so the sales inbox keeps a copy of each automated daily email.
    await transporter().sendMail({
      from: process.env.MAIL_FROM || `CloudGen Technologies <${process.env.SMTP_USER}>`,
      to,
      cc: useCc ? ccList(to) : undefined,
      subject,
      text,
      html,
    });
    await recordSend({ id, email: to, kind, subject, status: "sent", recipientCount });
    if (mailboxCache.count != null) mailboxCache.count += recipientCount;
    return { sent: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "send failed";
    if (/ratelimit|rate limit|sending limit|daily (?:sending )?limit|450|451|452|552|554/i.test(message)) {
      await markSmtpPaused().catch(() => null);
    }
    await recordSend({
      id,
      email: to,
      kind,
      subject,
      status: "failed",
      error: message,
      recipientCount,
    });
    return { sent: false, error: message };
  }
}

async function isUnsubscribed(email) {
  const client = await db();
  if (!client) return memory.unsubscribed.has(email);
  const result = await client.query(`SELECT email FROM cg_unsubscribes WHERE email = $1`, [email]);
  return result.rowCount > 0;
}

async function findRecentLead(email) {
  const client = await db();
  if (!client) {
    return memory.leads
      .filter((lead) => lead.email === email)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  }
  const result = await client.query(
    `SELECT * FROM cg_leads WHERE email = $1 ORDER BY created_at DESC LIMIT 1`,
    [email],
  );
  return result.rows[0];
}

async function saveLead(lead) {
  const client = await db();
  if (!client) {
    memory.leads.push(lead);
    return;
  }
  await client.query(
    `INSERT INTO cg_leads (id, email, full_name, phone, organization, interest, message, sites, kind, source, score, band, tags, status, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$15)`,
    [
      lead.id,
      lead.email,
      lead.full_name,
      lead.phone,
      lead.organization,
      lead.interest,
      lead.message,
      lead.sites,
      lead.kind,
      lead.source,
      lead.score,
      lead.band,
      lead.tags,
      lead.status,
      lead.created_at,
    ],
  );
}

async function touchLead(id) {
  const client = await db();
  if (!client) {
    const lead = memory.leads.find((item) => item.id === id);
    if (lead) lead.updated_at = new Date().toISOString();
    return;
  }
  await client.query(`UPDATE cg_leads SET updated_at = NOW() WHERE id = $1`, [id]);
}

async function saveEvent(event) {
  const client = await db();
  if (!client) {
    memory.events.push(event);
    return;
  }
  await client.query(
    `INSERT INTO cg_lead_events (id, lead_id, email, kind, detail) VALUES ($1,$2,$3,$4,$5)`,
    [event.id, event.lead_id, event.email, event.kind, event.detail],
  );
}

async function scheduleFollowup(email, audience, step, days) {
  const due = new Date(Date.now() + days * 86_400_000).toISOString();
  const row = {
    id: randomUUID(),
    email,
    audience,
    step,
    due_at: due,
    status: "pending",
  };
  const client = await db();
  if (!client) {
    memory.followups.push(row);
    return;
  }
  await client.query(
    `INSERT INTO cg_followups (id, email, audience, step, due_at, status) VALUES ($1,$2,$3,$4,$5,'pending')`,
    [row.id, email, audience, step, due],
  );
}

function normalizeLead(body) {
  const email = normalizeEmail(body.email);
  return {
    id: String(body.id || randomUUID()),
    email,
    full_name: String(body.fullName || body.full_name || "").trim().slice(0, 120),
    phone: String(body.phone || "").trim().slice(0, 40),
    organization: String(body.organization || "").trim().slice(0, 160),
    interest: String(body.interest || "").trim().slice(0, 200),
    message: String(body.message || "").trim().slice(0, 4000),
    sites: String(body.sites || "").trim().slice(0, 8),
    kind: String(body.kind || "contact").trim().slice(0, 40),
    source: String(body.source || "website").trim().slice(0, 40),
  };
}

async function intake(payload) {
  const { body, headers } = unwrap(payload);
  if (!webhookAllowed({ ...payload, ...body, headers }, headers)) {
    return { status: 401, body: { ok: false, error: "Invalid webhook secret" } };
  }
  const lead = normalizeLead(body);
  if (!validEmail(lead.email) || isDisposable(lead.email)) {
    return { status: 400, body: { ok: false, error: "A valid business email is required" } };
  }
  if (lead.full_name.length < 2 || lead.organization.length < 2) {
    return { status: 400, body: { ok: false, error: "Name and organisation are required" } };
  }
  if (await isUnsubscribed(lead.email)) {
    return { status: 200, body: { ok: true, skipped: "unsubscribed" } };
  }

  const scored = scoreLead(lead);
  const tags = solutionInterest(`${lead.interest} ${lead.message}`).join(",");
  const existing = await findRecentLead(lead.email);
  const recent =
    existing && Date.now() - new Date(existing.created_at).getTime() < 14 * 86_400_000;

  if (recent) {
    await touchLead(existing.id);
    await saveEvent({
      id: randomUUID(),
      lead_id: existing.id,
      email: lead.email,
      kind: lead.kind,
      detail: "repeat within 14 days",
    });
    const hours = (Date.now() - new Date(existing.updated_at || existing.created_at).getTime()) / 3_600_000;
    if (hours >= 24 && process.env.SALES_ALERTS_ENABLED !== "false") {
      await notifySales({ ...existing, ...lead, score: scored.score, band: scored.band, tags }, true);
    }
    return {
      status: 200,
      body: { ok: true, duplicate: true, id: existing.id, score: scored.score, band: scored.band },
    };
  }

  const stored = {
    ...lead,
    score: scored.score,
    band: scored.band,
    tags,
    status: "new",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  await saveLead(stored);
  await saveEvent({
    id: randomUUID(),
    lead_id: stored.id,
    email: stored.email,
    kind: stored.kind,
    detail: `scored ${stored.score} ${stored.band}`,
  });

  let notified = false;
  if (process.env.SALES_ALERTS_ENABLED !== "false") {
    const result = await notifySales(stored, false);
    notified = Boolean(result.sent || result.queued);
  }

  if (process.env.INBOUND_NURTURE_ENABLED === "true") {
    await scheduleFollowup(stored.email, "inbound", "day1", 1);
    await scheduleFollowup(stored.email, "inbound", "day3", 3);
    await scheduleFollowup(stored.email, "inbound", "day7", 7);
  }

  let whatsappReminders = { scheduled: 0 };
  if (stored.kind === "demo" || stored.kind === "demo-test") {
    whatsappReminders = await scheduleDemoReminders(await db(), {
      kind: stored.kind,
      phone: stored.phone,
      fullName: stored.full_name,
      organization: stored.organization,
      interest: stored.interest,
      preferredDemoAt: body.preferredDemoAt || body.preferred_demo_at,
    }).catch(() => ({ scheduled: 0 }));
  }

  return {
    status: 200,
    body: {
      ok: true,
      id: stored.id,
      score: stored.score,
      band: stored.band,
      tags: tags ? tags.split(",") : [],
      notified,
      whatsappReminders,
    },
  };
}

function salesAlertContent(lead, repeat) {
  const subject = `SmartPatrol — free demo & clear pricing for ${lead.organization || lead.full_name || "your team"}`;
  const rows = [
    ["Score", `${lead.score} (${lead.band})`],
    ["Type", lead.kind],
    ["Name", lead.full_name],
    ["Email", lead.email],
    ["Phone", lead.phone || "—"],
    ["Organisation", lead.organization],
    ["Interest", lead.interest || "—"],
    ["Sites", lead.sites || "—"],
    ["Solutions", lead.tags || "—"],
    ["Message", lead.message || "—"],
  ];
  const text = [
    repeat ? "A returning enquiry arrived within the last 14 days." : "A new website enquiry is ready for follow-up.",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Regards,",
    "CloudGen lead desk",
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#1a1f2c"><h2 style="margin:0 0 8px">${escapeHtml(subject)}</h2><table style="border-collapse:collapse;font-size:14px">${rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#5c6b7a">${escapeHtml(label)}</td><td style="padding:4px 0">${escapeHtml(value)}</td></tr>`,
    )
    .join("")}</table></div>`;
  return { subject, text, html };
}

async function notifySales(lead, repeat) {
  const to = process.env.LEAD_INBOX || "sales@cloudgentechnologies.com";
  const content = salesAlertContent(lead, repeat);
  return deliver({ to, ...content, kind: "sales-alert" });
}

async function retryFailedSalesAlerts() {
  const client = await db();
  if (!client || !mailReady()) return { retried: 0 };
  const failed = await client.query(
    `SELECT id, subject, created_at FROM cg_sends
     WHERE kind = 'sales-alert' AND status = 'failed'
       AND created_at > NOW() - INTERVAL '2 days'
     ORDER BY created_at ASC
     LIMIT 10`,
  );
  let retried = 0;
  for (const row of failed.rows) {
    const already = await client.query(
      `SELECT id FROM cg_sends
       WHERE kind = 'sales-alert' AND status = 'sent' AND subject = $1 AND created_at >= $2
       LIMIT 1`,
      [row.subject, row.created_at],
    );
    if (already.rowCount) {
      await client.query(`UPDATE cg_sends SET status = 'sent', error = NULL WHERE id = $1`, [row.id]);
      continue;
    }
    const leadResult = await client.query(
      `SELECT * FROM cg_leads
       WHERE created_at <= $1::timestamptz + INTERVAL '5 seconds'
       ORDER BY created_at DESC
       LIMIT 1`,
      [row.created_at],
    );
    const lead = leadResult.rows[0];
    if (!lead) continue;
    const content = salesAlertContent(lead, false);
    const to = process.env.LEAD_INBOX || "sales@cloudgentechnologies.com";
    try {
      await transporter().sendMail({
        from: process.env.MAIL_FROM || `CloudGen Technologies <${process.env.SMTP_USER}>`,
        to,
        cc: ccList(to),
        subject: content.subject,
        text: content.text,
        html: content.html,
      });
      await client.query(`UPDATE cg_sends SET status = 'sent', error = NULL WHERE id = $1`, [row.id]);
      retried += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "send failed";
      await client.query(`UPDATE cg_sends SET error = $2 WHERE id = $1`, [row.id, message]);
      if (/ratelimit|rate limit|451/i.test(message)) break;
    }
  }
  return { retried };
}

async function upsertProspect(input) {
  const email = normalizeEmail(input.email);
  const row = {
    id: prospectId(email),
    email,
    full_name: input.fullName || input.contactName || input.full_name || "Team",
    title: input.title || input.role || "",
    organization: input.organization,
    company_type: input.companyType || input.company_type || "",
    industry: input.industry || "",
    region: input.region || "",
    country: input.country || "",
    website: input.website || "",
    pain: input.pain || "",
    angle: input.angle || "",
    status: input.status || "approved",
    source: input.source || "catalog",
  };
  const client = await db();
  if (!client) {
    const index = memory.prospects.findIndex((item) => item.email === email);
    if (index >= 0) memory.prospects[index] = { ...memory.prospects[index], ...row };
    else memory.prospects.push({ ...row, last_contacted_at: null, created_at: new Date().toISOString() });
    return row;
  }
  await client.query(
    `INSERT INTO cg_prospects (id, email, full_name, title, organization, company_type, industry, region, country, website, pain, angle, status, source)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     ON CONFLICT (email) DO UPDATE SET
       full_name = EXCLUDED.full_name,
       title = COALESCE(NULLIF(EXCLUDED.title, ''), cg_prospects.title),
       organization = EXCLUDED.organization,
       company_type = EXCLUDED.company_type,
       industry = EXCLUDED.industry,
       region = EXCLUDED.region,
       country = EXCLUDED.country,
       website = EXCLUDED.website,
       pain = EXCLUDED.pain,
       angle = EXCLUDED.angle,
       status = EXCLUDED.status`,
    [
      row.id,
      row.email,
      row.full_name,
      row.title,
      row.organization,
      row.company_type,
      row.industry,
      row.region,
      row.country,
      row.website,
      row.pain,
      row.angle,
      row.status,
      row.source,
    ],
  );
  return row;
}

async function listProspects() {
  const client = await db();
  if (!client) return memory.prospects;
  const result = await client.query(`SELECT * FROM cg_prospects ORDER BY created_at DESC`);
  return result.rows;
}

async function markContacted(email) {
  const client = await db();
  if (!client) {
    const row = memory.prospects.find((item) => item.email === email);
    if (row) row.last_contacted_at = new Date().toISOString();
    return;
  }
  await client.query(`UPDATE cg_prospects SET last_contacted_at = NOW(), status = 'contacted' WHERE email = $1`, [
    email,
  ]);
}

async function sentToday(email) {
  const today = istDateKey();
  const client = await db();
  const rows = client
    ? (
        await client.query(
          `SELECT created_at FROM cg_sends WHERE email = $1 AND kind IN ('outreach','followup') AND status = 'sent'`,
          [email],
        )
      ).rows
    : memory.sends.filter(
        (item) => item.email === email && ["outreach", "followup"].includes(item.kind) && item.status === "sent",
      );
  return rows.some((item) => istDateKey(new Date(item.created_at)) === today);
}

async function handoffProspect(prospect) {
  const secret = process.env.CLOUDGEN_CRON_SECRET?.trim();
  const site = (process.env.CLOUDGEN_SITE_URL || "https://www.cloudgentechnologies.com").replace(/\/$/, "");
  if (!secret) return { handedOff: false };
  try {
    const response = await fetch(`${site}/api/outreach/prospects`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${secret}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: prospect.email,
        fullName: prospect.full_name,
        title: prospect.title || undefined,
        organization: prospect.organization,
        companyType: prospect.company_type,
        industry: prospect.industry,
        region: prospect.region || undefined,
        country: prospect.country || undefined,
        website: prospect.website || undefined,
        status: "approved",
        notes: "Added by the n8n lead generation workflow",
      }),
    });
    return { handedOff: response.ok, status: response.status };
  } catch (error) {
    return { handedOff: false, error: error instanceof Error ? error.message : "handoff failed" };
  }
}

async function emailAlreadyKnown(email) {
  if (await isUnsubscribed(email)) return true;
  const client = await db();
  if (!client) {
    return (
      memory.prospects.some((item) => item.email === email) ||
      memory.leads.some((item) => item.email === email)
    );
  }
  const prospect = await client.query(`SELECT email FROM cg_prospects WHERE email = $1`, [email]);
  if (prospect.rowCount) return true;
  const lead = await client.query(`SELECT email FROM cg_leads WHERE lower(email) = $1 LIMIT 1`, [email]);
  return lead.rowCount > 0;
}

async function fetchText(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml",
      },
    });
    if (!response.ok && response.status !== 202) return "";
    return (await response.text()).slice(0, 400_000);
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

function emailsIn(html) {
  const text = String(html || "")
    .replaceAll("&amp;", "&")
    .replaceAll("&#64;", "@")
    .replaceAll("[at]", "@")
    .replaceAll("(at)", "@")
    .replace(/\\u003e/gi, ">")
    .replace(/u003e/gi, ">")
    .replace(/\\u003c/gi, "<")
    .replace(/u003c/gi, "<");
  const found = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
  return [...new Set(found.map((email) => normalizeEmail(email.replace(/\.$/, ""))))];
}

function resultUrls(html) {
  const urls = [];
  for (const match of String(html || "").matchAll(/uddg=([^&"]+)/g)) {
    try {
      const url = new URL(decodeURIComponent(match[1] || ""));
      if (!/^https?:$/.test(url.protocol)) continue;
      if (/duckduckgo\.|bing\.com|google\.|youtube\.|facebook\.|linkedin\.|instagram\./i.test(url.hostname)) continue;
      urls.push(url.toString());
    } catch {
      // Ignore malformed result links.
    }
  }
  return [...new Set(urls)].slice(0, 12);
}

function usableBusinessEmail(email, pageHost) {
  if (!validEmail(email) || isDisposable(email)) return false;
  const [local, domain] = email.split("@");
  if (!local || !domain) return false;
  if (/^(gmail\.com|yahoo\.com|yahoo\.co\.in|hotmail\.com|outlook\.com|live\.com|icloud\.com|rediffmail\.com)$/i.test(domain)) {
    return false;
  }
  if (/^(noreply|no-reply|donotreply|do-not-reply|privacy|abuse|postmaster|webmaster|hr|jobs|careers|billing|invoice|press|media|mediarelations|investor|investorrelations|ir|example)$/i.test(local)) {
    return false;
  }
  if (/(cloudgentechnologies\.com|example\.|sentry\.io|schema\.org)$/i.test(domain)) return false;
  if (/\.(png|jpg|jpeg|gif|webp|svg|css|js)$/i.test(domain)) return false;
  if (/u003[ce]/i.test(email)) return false;
  const host = String(pageHost || "").replace(/^www\./, "").toLowerCase();
  const label = domain.split(".")[0] || "";
  const hostLabel = host.split(".")[0] || "";
  const role = /^(info|sales|contact|hello|enquiry|enquiries|marketing|office|admin|business)$/i.test(local);
  if (!host) return role;
  return role || domain === host || host.endsWith(`.${domain}`) || domain.endsWith(`.${host}`) || host.includes(label) || domain.includes(hostLabel);
}

function decodeHtml(value) {
  return String(value || "")
    .replaceAll("&amp;", "&")
    .replaceAll("&ndash;", "-")
    .replaceAll("&#8211;", "-")
    .replaceAll("&mdash;", "-")
    .replaceAll("&#8212;", "-")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&#39;", "'")
    .replaceAll("&quot;", '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function organizationFrom(html, host) {
  const fallback = String(host || "")
    .replace(/^www\./, "")
    .split(".")[0]
    .replaceAll("-", " ");
  const title = decodeHtml(String(html || "").match(/<title[^>]*>([^<]{3,120})<\/title>/i)?.[1] || "")
    .replace(/\s+/g, " ")
    .trim();
  const cleaned = title
    .replace(/^(contact us|contact|get in touch)\s*[-|:]\s*/i, "")
    .replace(/^(contact us|contact|get in touch)\s+/i, "")
    .replace(/\s*[-|:]\s*(contact us|contact|home)$/i, "")
    .replace(/^[-|:]\s*/, "")
    .trim();
  if (!cleaned || cleaned.length < 4 || /^(contact|contact us|home|get in touch|us)$/i.test(cleaned)) {
    return fallback ? fallback.replace(/\b\w/g, (letter) => letter.toUpperCase()) : String(host || "").replace(/^www\./, "");
  }
  return cleaned.slice(0, 80);
}

function contactRank(email) {
  const local = String(email || "").split("@")[0] || "";
  if (/^(sales|business|bd)$/i.test(local)) return 0;
  if (/^(info|contact|hello|enquiry|enquiries|office)$/i.test(local)) return 1;
  if (/sales|enquir|contact/i.test(local)) return 2;
  return 3;
}

async function fetchPages(urls) {
  const pages = [];
  for (let index = 0; index < urls.length; index += 4) {
    const slice = urls.slice(index, index + 4);
    const htmls = await Promise.all(slice.map((url) => fetchText(url, 4000)));
    slice.forEach((url, offset) => pages.push({ url, html: htmls[offset] }));
  }
  return pages;
}

async function searchPublicLeads(segment, limit, market, found = [], seen = new Set()) {
  const queries = [
    `${segment.companyType.replaceAll("-", " ")} company contact email ${market}`,
    `facility management company contact email ${market}`,
    `security services company sales email ${market}`,
    `property management company contact email ${market}`,
    `security company contact email ${market}`,
    `building maintenance company email ${market}`,
  ];
  for (const query of queries) {
    if (found.length >= limit) break;
    const html = await fetchText(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`);
    const candidates = [];
    for (const email of emailsIn(html)) candidates.push({ email, html, host: "", website: "" });
    for (const page of await fetchPages(resultUrls(html))) {
      if (candidates.length > 80) break;
      let host = "";
      try {
        host = new URL(page.url).hostname;
      } catch {
        continue;
      }
      for (const email of emailsIn(page.html)) candidates.push({ email, html: page.html, host, website: page.url });
    }
    candidates.sort((a, b) => contactRank(a.email) - contactRank(b.email));
    const perCompany = new Map();
    for (const item of found) {
      const domain = item.email.split("@")[1] || "";
      perCompany.set(domain, (perCompany.get(domain) || 0) + 1);
    }
    for (const candidate of candidates) {
      if (found.length >= limit) break;
      if (seen.has(candidate.email) || !usableBusinessEmail(candidate.email, candidate.host)) continue;
      if (await emailAlreadyKnown(candidate.email)) continue;
      const domain = candidate.email.split("@")[1] || "";
      if ((perCompany.get(domain) || 0) >= 2) continue;
      seen.add(candidate.email);
      perCompany.set(domain, (perCompany.get(domain) || 0) + 1);
      found.push({
        email: candidate.email,
        organization: candidate.host
          ? organizationFrom(candidate.html, candidate.host)
          : organizationFrom("", candidate.email.split("@")[1]),
        companyType: segment.companyType,
        industry: segment.industry,
        region: regionForMarket(market),
        country: market,
        website: candidate.website,
        contactName: "Team",
        title: segment.role,
        pain: segment.pain,
        angle: segment.angle,
        source: "search",
        status: "approved",
      });
    }
  }
  return found;
}

async function saveGenerationBatch(batch) {
  const client = await db();
  if (!client) {
    memory.reports.push({ id: batch.id, subject: "generation", body: JSON.stringify(batch), created_at: new Date().toISOString() });
    return;
  }
  await client.query(`INSERT INTO cg_generation_batches (id, payload) VALUES ($1, $2)`, [batch.id, JSON.stringify(batch)]);
}

async function latestGenerationBatch() {
  const client = await db();
  if (!client) {
    const row = [...memory.reports].reverse().find((item) => item.subject === "generation");
    return row ? JSON.parse(row.body) : null;
  }
  const result = await client.query(`SELECT payload FROM cg_generation_batches ORDER BY created_at DESC LIMIT 1`);
  return result.rows[0] ? JSON.parse(result.rows[0].payload) : null;
}

async function generatedLeadEmails() {
  const client = await db();
  const payloads = client
    ? (await client.query(`SELECT payload FROM cg_generation_batches ORDER BY created_at ASC`)).rows.map((row) =>
        JSON.parse(row.payload),
      )
    : memory.reports.filter((item) => item.subject === "generation").map((item) => JSON.parse(item.body));
  const emails = [];
  const seen = new Set();
  for (const batch of payloads) {
    for (const lead of batch.leads || []) {
      const email = normalizeEmail(lead.email);
      if (!email || seen.has(email)) continue;
      seen.add(email);
      emails.push(email);
    }
  }
  return emails;
}

function regionForMarket(market) {
  const value = String(market || "").toLowerCase();
  if (value.includes("india")) return "india";
  if (/(united states|usa|canada)/.test(value)) return "us";
  if (/(united kingdom|united arab|uae|saudi|qatar|bahrain|kuwait|germany|france|south africa|netherlands)/.test(value)) {
    return "emea";
  }
  return "apac";
}

function regionalCatalog(rows, limit) {
  const order = ["emea", "us", "apac", "india"];
  const buckets = order.map((region) => rows.filter((item) => (item.region || regionForMarket(item.country)) === region));
  const selected = [];
  let added = true;
  while (selected.length < limit && added) {
    added = false;
    for (const bucket of buckets) {
      const next = bucket.shift();
      if (!next) continue;
      selected.push(next);
      added = true;
      if (selected.length >= limit) break;
    }
  }
  return selected;
}

async function generateLeads() {
  const segment = segmentForDay();
  const limit = Math.min(40, Math.max(dailyLimit(process.env.OUTREACH_DAILY_LIMIT), 15));
  const markets = [
    "India",
    "Singapore",
    "Malaysia",
    "Australia",
    "New Zealand",
    "Philippines",
    "Thailand",
    "Indonesia",
    "Japan",
    "Hong Kong",
    "United Arab Emirates",
    "Saudi Arabia",
    "Qatar",
    "United Kingdom",
    "Germany",
    "South Africa",
    "United States",
    "Canada",
  ];
  const day = Math.floor(Date.now() / 86_400_000);
  const market = markets[day % markets.length];
  const selected = [];
  const seen = new Set();
  const perMarket = Math.max(1, Math.ceil(limit / markets.length));
  for (let offset = 0; offset < markets.length && selected.length < limit; offset += 1) {
    const nextMarket = markets[(day + offset) % markets.length];
    const marketLimit = Math.min(limit, selected.length + perMarket);
    await searchPublicLeads(segment, marketLimit, nextMarket, selected, seen);
  }
  for (let offset = 0; offset < markets.length && selected.length < limit; offset += 1) {
    const nextMarket = markets[(day + offset) % markets.length];
    await searchPublicLeads(segment, limit, nextMarket, selected, seen);
  }

  if (selected.length < limit) {
    const matching = catalog.filter(
      (item) =>
        item.companyType === segment.companyType &&
        (item.industries || []).includes(segment.industry),
    );
    const pool = regionalCatalog([...matching, ...catalog.filter((item) => !matching.includes(item))], catalog.length);
    for (const item of pool) {
      if (selected.length >= limit) break;
      const email = normalizeEmail(item.email);
      if (!validEmail(email) || (await emailAlreadyKnown(email))) continue;
      if (selected.some((row) => row.email === email)) continue;
      selected.push({
        ...item,
        email,
        contactName: item.contactName || "Team",
        title: segment.role,
        industry: segment.industry,
        pain: segment.pain,
        angle: segment.angle,
        source: "catalog",
        status: "approved",
      });
    }
  }

  const stored = [];
  for (const item of selected) {
    stored.push(await upsertProspect(item));
  }

  const batch = {
    id: randomUUID(),
    date: istDateKey(),
    market,
    segment,
    leads: stored.map((item, index) => ({
      email: item.email,
      organization: item.organization,
      country: selected[index]?.country || "",
      website: item.website,
      source: selected[index]?.source || item.source,
      companyType: item.company_type,
      industry: item.industry,
    })),
  };
  await saveGenerationBatch(batch);
  return { ok: true, batchId: batch.id, date: batch.date, market, segment, stored: batch.leads.length, leads: batch.leads };
}

async function emailGeneratedLeads() {
  const batch = await latestGenerationBatch();
  if (!batch) return { ok: true, emailed: false, count: 0 };
  const subject = `CloudGen n8n generated leads for ${batch.date}`;
  const countries = [...new Set((batch.leads || []).map((lead) => lead.country).filter(Boolean))];
  const marketLabel = countries.join(", ") || batch.market;
  const lines = [
    "New leads generated by n8n",
    `Date: ${batch.date} IST`,
    `Market: ${marketLabel}`,
    `Segment: ${batch.segment.companyType} / ${batch.segment.industry} / ${batch.segment.role}`,
    `New leads: ${batch.leads.length}`,
    "",
    ...batch.leads.map(
      (lead) =>
        `${lead.organization} · ${lead.email} · ${lead.country || "—"} · ${lead.source} · ${lead.website || "—"}`,
    ),
  ];
  const html = `<div style="font-family:Arial,sans-serif;color:#1a1f2c"><h2>New leads generated by n8n</h2><p>${escapeHtml(batch.date)} IST · ${escapeHtml(marketLabel)}</p><p>${escapeHtml(batch.segment.companyType)} / ${escapeHtml(batch.segment.industry)} / ${escapeHtml(batch.segment.role)}</p><p>New leads: ${batch.leads.length}</p><ul>${batch.leads
    .map(
      (lead) =>
        `<li>${escapeHtml(lead.organization)} · ${escapeHtml(lead.email)} · ${escapeHtml(lead.country || "—")} · ${escapeHtml(lead.source)} · ${escapeHtml(lead.website || "—")}</li>`,
    )
    .join("")}</ul></div>`;
  const to = process.env.LEAD_INBOX || "sales@cloudgentechnologies.com";
  const result = await deliver({ to, subject, text: lines.join("\n"), html, kind: "generated-leads" });
  return { ok: true, emailed: Boolean(result.sent), count: batch.leads.length, subject, mail: result };
}

async function queueGeneratedLeads() {
  const batch = await latestGenerationBatch();
  const leads = batch?.leads || [];
  const prospects = await listProspects();
  const handoffs = [];
  for (const lead of leads) {
    const prospect = prospects.find((item) => item.email === lead.email);
    if (!prospect || (await isUnsubscribed(prospect.email))) continue;
    handoffs.push({ email: prospect.email, ...(await handoffProspect(prospect)) });
  }

  const sends = [];
  const skipped = [];
  const sendLimit = generatedDailyLimit();
  let sentCustomers = await sentKindToday("outreach");
  if (process.env.OUTREACH_SEND_ENABLED === "true") {
    const latestEmails = new Set(leads.map((lead) => normalizeEmail(lead.email)));
    const pending = [];
    for (const email of latestEmails) pending.push(email);
    for (const email of await generatedLeadEmails()) {
      if (latestEmails.has(email)) continue;
      const prospect = prospects.find((item) => item.email === email);
      if (prospect && !prospect.last_contacted_at) pending.push(email);
    }
    const mailbox = await readSharedMailbox().catch(() => ({ outreachToday: new Set() }));

    for (const email of pending) {
      if (sentCustomers >= sendLimit) {
        skipped.push({ email, reason: "daily-generated-cap" });
        continue;
      }
      const prospect = prospects.find((item) => item.email === email);
      if (!prospect) {
        skipped.push({ email, reason: "missing" });
        continue;
      }
      if (await isUnsubscribed(prospect.email)) {
        skipped.push({ email, reason: "unsubscribed" });
        continue;
      }
      if (await sentToday(prospect.email)) {
        skipped.push({ email, reason: "already-sent-today" });
        continue;
      }
      if (mailbox.outreachToday?.has(normalizeEmail(prospect.email))) {
        skipped.push({ email, reason: "already-emailed-from-sales" });
        continue;
      }
      if (prospect.last_contacted_at && istDateKey(new Date(prospect.last_contacted_at)) === istDateKey()) {
        skipped.push({ email, reason: "already-contacted-today" });
        continue;
      }
      if (!latestEmails.has(email) && prospect.last_contacted_at) continue;
      const copy = outreachCopy(prospect, unsubUrl(prospect.email));
      const result = await deliver({
        to: prospect.email,
        subject: copy.subject,
        text: copy.text,
        html: copy.html,
        kind: "outreach",
        cc: true,
      });
      sends.push({ email: prospect.email, ...result });
      if (result.sent) {
        sentCustomers += 1;
        mailbox.outreachToday?.add(normalizeEmail(prospect.email));
        await markContacted(prospect.email);
        await scheduleFollowup(prospect.email, "outreach", "day3", 3);
        await scheduleFollowup(prospect.email, "outreach", "day7", 7);
      } else if (result.queued) {
        skipped.push({ email: prospect.email, reason: result.error || "queued" });
        break;
      }
    }
  }

  return {
    ok: true,
    queued: leads.length,
    emails: leads.map((lead) => lead.email),
    handoffs,
    sends,
    skipped,
    sendLimit,
    sentCustomers,
    sendEnabled: process.env.OUTREACH_SEND_ENABLED === "true",
  };
}

async function runOutreach() {
  const generated = await generateLeads();
  const generatedMail = await emailGeneratedLeads();
  const queued = await queueGeneratedLeads();
  const segment = segmentForDay();
  const limit = dailyLimit(process.env.OUTREACH_DAILY_LIMIT);
  const matching = catalog.filter(
    (item) =>
      item.companyType === segment.companyType &&
      (item.industries || []).includes(segment.industry),
  );
  const poolItems = regionalCatalog(
    matching.length ? matching : catalog.filter((item) => item.companyType === segment.companyType),
    catalog.length,
  );
  const selected = [];
  for (const item of poolItems) {
    if (selected.length >= Math.max(limit, 5)) break;
    const email = normalizeEmail(item.email);
    if (await isUnsubscribed(email)) continue;
    selected.push({
      ...item,
      fullName: item.contactName || "Team",
      title: segment.role,
      industry: segment.industry,
      pain: segment.pain,
      angle: segment.angle,
      source: "catalog",
      status: "approved",
    });
  }

  const saved = [];
  for (const item of selected) {
    saved.push(await upsertProspect(item));
  }

  const handoffs = [];
  for (const prospect of saved) {
    handoffs.push({ email: prospect.email, ...(await handoffProspect(prospect)) });
  }

  // Catalog outreach stays on the website. n8n emails only the leads it generated,
  // inside N8N_GENERATED_DAILY_LIMIT, so the shared mailbox is not sent twice.
  const sends = [];

  return {
    ok: true,
    generated,
    generatedMail,
    queued,
    segment,
    selected: saved.map((item) => item.email),
    handoffs,
    sends,
    sendEnabled: process.env.OUTREACH_SEND_ENABLED === "true",
  };
}

async function dueFollowups() {
  const client = await db();
  if (!client) {
    const now = Date.now();
    return memory.followups.filter((item) => item.status === "pending" && new Date(item.due_at).getTime() <= now);
  }
  const result = await client.query(
    `SELECT * FROM cg_followups WHERE status = 'pending' AND due_at <= NOW() ORDER BY due_at ASC LIMIT 40`,
  );
  return result.rows;
}

async function setFollowupStatus(id, status) {
  const client = await db();
  if (!client) {
    const row = memory.followups.find((item) => item.id === id);
    if (row) {
      row.status = status;
      if (status === "sent") row.sent_at = new Date().toISOString();
    }
    return;
  }
  await client.query(
    `UPDATE cg_followups SET status = $2, sent_at = CASE WHEN $2 = 'sent' THEN NOW() ELSE sent_at END WHERE id = $1`,
    [id, status],
  );
}

async function findProspect(email) {
  const rows = await listProspects();
  return rows.find((item) => item.email === email);
}

async function markReplies() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return { checked: false, replied: [] };
  if (process.env.IMAP_ENABLED === "false") return { checked: false, replied: [] };
  try {
    const { ImapFlow } = await import("imapflow");
    const client = new ImapFlow({
      host: process.env.IMAP_HOST || "imap.hostinger.com",
      port: Number(process.env.IMAP_PORT || 993),
      secure: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      logger: false,
    });
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    const replied = [];
    try {
      const since = new Date(Date.now() - 8 * 86_400_000);
      const prospects = await listProspects();
      for (const prospect of prospects) {
        if (!prospect.last_contacted_at) continue;
        const found = await client.search({ from: prospect.email, since });
        if (found.length) {
          replied.push(prospect.email);
          await cancelFollowups(prospect.email, "replied");
          const dbClient = await db();
          if (!dbClient) {
            prospect.status = "replied";
          } else {
            await dbClient.query(`UPDATE cg_prospects SET status = 'replied' WHERE email = $1`, [prospect.email]);
          }
        }
      }
    } finally {
      lock.release();
      await client.logout();
    }
    return { checked: true, replied };
  } catch (error) {
    return { checked: false, error: error instanceof Error ? error.message : "imap failed", replied: [] };
  }
}

async function cancelFollowups(email, status) {
  const client = await db();
  if (!client) {
    for (const item of memory.followups) {
      if (item.email === email && item.status === "pending") item.status = status;
    }
    return;
  }
  await client.query(`UPDATE cg_followups SET status = $2 WHERE email = $1 AND status = 'pending'`, [email, status]);
}

async function runFollowups() {
  await retryFailedSalesAlerts();
  const replies = await markReplies();
  const due = await dueFollowups();
  const results = [];
  let followupsSent = await sentKindToday("followup");
  const followupCap = followupDailyLimit();
  const mailbox = await readSharedMailbox().catch(() => ({ outreachToday: new Set() }));
  for (const item of due) {
    if (await isUnsubscribed(item.email)) {
      await setFollowupStatus(item.id, "unsubscribed");
      results.push({ email: item.email, step: item.step, status: "unsubscribed" });
      continue;
    }
    if (item.audience === "outreach" && process.env.OUTREACH_SEND_ENABLED !== "true") {
      results.push({ email: item.email, step: item.step, status: "held" });
      continue;
    }
    if (item.audience === "inbound" && process.env.INBOUND_NURTURE_ENABLED !== "true") {
      results.push({ email: item.email, step: item.step, status: "held" });
      continue;
    }
    if (await sentToday(item.email)) {
      results.push({ email: item.email, step: item.step, status: "deferred" });
      continue;
    }
    if (item.audience === "outreach" && followupsSent >= followupCap) {
      results.push({ email: item.email, step: item.step, status: "deferred", reason: "daily-followup-cap" });
      continue;
    }
    if (mailbox.outreachToday?.has(normalizeEmail(item.email))) {
      results.push({ email: item.email, step: item.step, status: "deferred", reason: "already-emailed-from-sales" });
      continue;
    }
    const prospect = (await findProspect(item.email)) || (await findRecentLead(item.email));
    if (!prospect) {
      await setFollowupStatus(item.id, "missing");
      continue;
    }
    if (prospect.status === "replied") {
      await setFollowupStatus(item.id, "replied");
      continue;
    }
    const copy =
      item.audience === "inbound"
        ? inboundNurtureCopy(prospect, item.step, unsubUrl(item.email))
        : followupCopy(prospect, item.step, unsubUrl(item.email));
    const sent = await deliver({
      to: item.email,
      subject: copy.subject,
      text: copy.text,
      html: copy.html,
      kind: "followup",
      cc: true,
    });
    if (sent.sent && item.audience === "outreach") followupsSent += 1;
    if (sent.queued) {
      results.push({ email: item.email, step: item.step, status: "deferred", ...sent });
      break;
    }
    await setFollowupStatus(item.id, sent.sent ? "sent" : "failed");
    results.push({ email: item.email, step: item.step, ...sent });
  }
  return { ok: true, replies, processed: results };
}

async function counts() {
  const client = await db();
  if (!client) {
    return {
      leads: memory.leads.length,
      hot: memory.leads.filter((item) => item.band === "hot").length,
      prospects: memory.prospects.length,
      sent: memory.sends.filter((item) => item.status === "sent").length,
      queued: memory.sends.filter((item) => item.status === "queued").length,
      pendingFollowups: memory.followups.filter((item) => item.status === "pending").length,
      unsubscribed: memory.unsubscribed.size,
    };
  }
  const one = async (sql) => Number((await client.query(sql)).rows[0].count);
  return {
    leads: await one(`SELECT COUNT(*)::int AS count FROM cg_leads`),
    hot: await one(`SELECT COUNT(*)::int AS count FROM cg_leads WHERE band = 'hot'`),
    prospects: await one(`SELECT COUNT(*)::int AS count FROM cg_prospects`),
    sent: await one(`SELECT COUNT(*)::int AS count FROM cg_sends WHERE status = 'sent'`),
    queued: await one(`SELECT COUNT(*)::int AS count FROM cg_sends WHERE status = 'queued'`),
    pendingFollowups: await one(`SELECT COUNT(*)::int AS count FROM cg_followups WHERE status = 'pending'`),
    unsubscribed: await one(`SELECT COUNT(*)::int AS count FROM cg_unsubscribes`),
  };
}

async function recentLeads() {
  const client = await db();
  if (!client) return memory.leads.slice(-12).reverse();
  const result = await client.query(
    `SELECT full_name, organization, email, kind, score, band, status, created_at
     FROM cg_leads ORDER BY created_at DESC LIMIT 12`,
  );
  return result.rows;
}

async function sendDailyReport() {
  const summary = await counts();
  const leads = await recentLeads();
  const subject = `SmartPatrol — free demo & clear pricing for daily report ${istDateKey()}`;
  const lines = [
    "Daily lead generation report",
    `Date: ${istDateKey()} IST`,
    "",
    `Inbound leads: ${summary.leads}`,
    `Hot leads: ${summary.hot}`,
    `Prospects: ${summary.prospects}`,
    `Emails sent: ${summary.sent}`,
    `Emails queued: ${summary.queued}`,
    `Pending follow-ups: ${summary.pendingFollowups}`,
    `Unsubscribed: ${summary.unsubscribed}`,
    "",
    "Recent leads",
    ...leads.map(
      (lead) =>
        `${lead.created_at} · ${lead.band || ""} ${lead.score || ""} · ${lead.organization} · ${lead.email} · ${lead.kind}`,
    ),
  ];
  const text = lines.join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#1a1f2c"><h2>Daily lead generation report</h2><p>${escapeHtml(istDateKey())} IST</p><ul><li>Inbound leads: ${summary.leads}</li><li>Hot leads: ${summary.hot}</li><li>Prospects: ${summary.prospects}</li><li>Emails sent: ${summary.sent}</li><li>Emails queued: ${summary.queued}</li><li>Pending follow-ups: ${summary.pendingFollowups}</li><li>Unsubscribed: ${summary.unsubscribed}</li></ul><h3>Recent leads</h3><ul>${leads
    .map(
      (lead) =>
        `<li>${escapeHtml(lead.organization)} · ${escapeHtml(lead.email)} · ${escapeHtml(lead.kind)} · ${escapeHtml(lead.band)} ${escapeHtml(lead.score)}</li>`,
    )
    .join("")}</ul></div>`;
  const to = process.env.LEAD_INBOX || "sales@cloudgentechnologies.com";
  const result = await deliver({ to, subject, text, html, kind: "daily-report" });
  const client = await db();
  if (!client) memory.reports.push({ subject, body: text, created_at: new Date().toISOString() });
  else {
    await client.query(`INSERT INTO cg_reports (id, subject, body) VALUES ($1,$2,$3)`, [
      randomUUID(),
      subject,
      text,
    ]);
  }
  return { ok: true, summary, report: result };
}

async function unsubscribe(payload) {
  const { body } = unwrap(payload);
  const email = normalizeEmail(body.email || payload.email);
  const token = String(body.token || payload.token || "");
  if (!validEmail(email) || !verifyUnsubscribeToken(email, token, UNSUB_SECRET)) {
    return { status: 400, body: { ok: false, error: "Invalid unsubscribe link" } };
  }
  const client = await db();
  if (!client) memory.unsubscribed.add(email);
  else {
    await client.query(`INSERT INTO cg_unsubscribes (email) VALUES ($1) ON CONFLICT DO NOTHING`, [email]);
  }
  await cancelFollowups(email, "unsubscribed");
  return { status: 200, body: { ok: true, email } };
}

async function addProspect(payload) {
  const { body, headers } = unwrap(payload);
  if (!webhookAllowed({ ...payload, ...body, headers }, headers)) {
    return { status: 401, body: { ok: false, error: "Invalid webhook secret" } };
  }
  const email = normalizeEmail(body.email);
  if (!validEmail(email) || !body.organization) {
    return { status: 400, body: { ok: false, error: "Email and organisation are required" } };
  }
  const saved = await upsertProspect({ ...body, email, source: "manual", status: body.status || "approved" });
  const handoff = await handoffProspect(saved);
  return { status: 200, body: { ok: true, id: saved.id, handoff } };
}

async function status() {
  const mailbox = await readSharedMailbox().catch(() => ({ count: null }));
  return {
    ok: true,
    mailConfigured: mailReady(),
    outreachSendEnabled: process.env.OUTREACH_SEND_ENABLED === "true",
    inboundNurtureEnabled: process.env.INBOUND_NURTURE_ENABLED === "true",
    counts: await counts(),
    segment: segmentForDay(),
    quota: {
      mailboxCeiling: mailboxCeiling(),
      mailboxSent: mailbox.count,
      n8nSmtpLimit: smtpDailyLimit(),
      n8nSent: await smtpSentTodayCount().catch(() => null),
      generatedDailyLimit: generatedDailyLimit(),
      generatedSentToday: await sentKindToday("outreach").catch(() => null),
      followupDailyLimit: followupDailyLimit(),
      followupsSentToday: await sentKindToday("followup").catch(() => null),
    },
  };
}

async function runCloudgenSeo(mode) {
  const secret = process.env.CLOUDGEN_CRON_SECRET?.trim();
  const site = (process.env.CLOUDGEN_SITE_URL || "https://www.cloudgentechnologies.com").replace(/\/$/, "");
  if (!secret) {
    return { ok: false, error: "CLOUDGEN_CRON_SECRET is not set on the VPS" };
  }
  const response = await fetch(`${site}/api/cron/seo-pipeline`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ mode, source: "n8n" }),
    signal: AbortSignal.timeout(290_000),
  });
  const body = await response.json().catch(() => ({
    ok: false,
    error: `SEO pipeline HTTP ${response.status}`,
  }));
  return { ...body, proxiedStatus: response.status };
}

function seoProxyStatus(result) {
  if (!result.proxiedStatus) return 503;
  return result.proxiedStatus >= 400 ? result.proxiedStatus : 200;
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://leads");
    if (req.method === "GET" && url.pathname === "/health") {
      return send(res, 200, { ok: true, service: "cloudgen-leads" });
    }
    if (await serveAiVideoFile(req, res, url)) return;
    if (!authorized(req)) return send(res, 401, { ok: false, error: "Unauthorized" });

    if (req.method === "POST" && url.pathname === "/leads") {
      const result = await intake(await readBody(req));
      return send(res, result.status, result.body);
    }
    if (req.method === "POST" && url.pathname === "/prospects") {
      const result = await addProspect(await readBody(req));
      return send(res, result.status, result.body);
    }
    if (req.method === "POST" && url.pathname === "/unsubscribe") {
      const payload = await readBody(req);
      const result = await unsubscribe({ ...payload, ...(payload.query || {}) });
      return send(res, result.status, result.body);
    }
    if (req.method === "POST" && url.pathname === "/outreach/run") {
      return send(res, 200, await runOutreach());
    }
    if (req.method === "POST" && url.pathname === "/leads/generate") {
      return send(res, 200, await generateLeads());
    }
    if (req.method === "POST" && url.pathname === "/reports/generated") {
      return send(res, 200, await emailGeneratedLeads());
    }
    if (req.method === "POST" && url.pathname === "/outreach/queue") {
      return send(res, 200, await queueGeneratedLeads());
    }
    if (req.method === "POST" && url.pathname === "/followups/run") {
      return send(res, 200, await runFollowups());
    }
    if (req.method === "POST" && url.pathname === "/reports/daily") {
      return send(res, 200, await sendDailyReport());
    }
    if (req.method === "GET" && url.pathname === "/status") {
      return send(res, 200, await status());
    }
    if (req.method === "POST" && url.pathname === "/whatsapp/audience/extract") {
      return send(res, 200, await extractAudience(await db(), catalog));
    }
    if (req.method === "POST" && url.pathname === "/whatsapp/audience/send") {
      return send(res, 200, await sendAudienceIntroductions(await db()));
    }
    if (req.method === "POST" && url.pathname === "/whatsapp/audience/digest") {
      return send(res, 200, await emailWhatsAppDigest(await db(), deliver));
    }
    if (req.method === "POST" && url.pathname === "/whatsapp/reminders/run") {
      return send(res, 200, await processDueReminders(await db()));
    }
    if (req.method === "POST" && url.pathname === "/whatsapp/followups/run") {
      return send(res, 200, await processDueWhatsAppFollowups(await db()));
    }
    if (req.method === "POST" && url.pathname === "/whatsapp/inbound") {
      return send(res, 200, await handleInbound(await db(), await readBody(req)));
    }
    if (req.method === "GET" && url.pathname === "/whatsapp/verify") {
      const query = Object.fromEntries(url.searchParams.entries());
      const verified = verifyWhatsAppWebhook(query);
      return send(res, verified.ok ? 200 : 403, verified);
    }
    if (req.method === "GET" && url.pathname === "/whatsapp/status") {
      return send(res, 200, await whatsappStatus(await db()));
    }
    if (req.method === "POST" && url.pathname === "/seo/pipeline") {
      const body = await readBody(req);
      const mode = ["full", "index", "monitor"].includes(body.mode) ? body.mode : "full";
      const result = await runCloudgenSeo(mode);
      return send(res, seoProxyStatus(result), result);
    }
    if (req.method === "POST" && url.pathname === "/seo/index") {
      const result = await runCloudgenSeo("index");
      return send(res, seoProxyStatus(result), result);
    }
    if (req.method === "POST" && url.pathname === "/seo/monitor") {
      const result = await runCloudgenSeo("monitor");
      return send(res, seoProxyStatus(result), result);
    }
    if (req.method === "POST" && url.pathname === "/ai-video/start") {
      return send(res, 200, await startAiVideoJob(await db()));
    }
    if (req.method === "POST" && url.pathname === "/ai-video/poll") {
      return send(res, 200, await pollAiVideoJobs(await db()));
    }
    if (req.method === "POST" && url.pathname === "/ai-video/digest") {
      return send(res, 200, await emailAiVideoDigest(await db(), deliver));
    }
    if (req.method === "GET" && url.pathname === "/ai-video/status") {
      return send(res, 200, await aiVideoStatus(await db()));
    }
    return send(res, 404, { ok: false, error: "Not found" });
  } catch (error) {
    console.error(error);
    return send(res, 500, { ok: false, error: error instanceof Error ? error.message : "Server error" });
  }
});

await migrate();
await migrateWhatsApp(await db());
await migrateAiVideo(await db());
server.listen(PORT, "0.0.0.0", () => {
  console.log(`cloudgen-leads listening on ${PORT}`);
  retryFailedSalesAlerts().catch((error) => {
    console.error("[leads] sales alert retry failed", error);
  });
});

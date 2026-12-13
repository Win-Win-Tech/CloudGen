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
    `INSERT INTO cg_sends (id, email, kind, subject, status, error) VALUES ($1,$2,$3,$4,$5,$6)`,
    [row.id, row.email, row.kind, row.subject, row.status, row.error || null],
  );
}

async function deliver({ to, subject, text, html, kind, cc }) {
  const id = randomUUID();
  if (!mailReady()) {
    await recordSend({ id, email: to, kind, subject, status: "queued", error: "SMTP is not configured" });
    return { sent: false, queued: true };
  }
  try {
    await transporter().sendMail({
      from: process.env.MAIL_FROM || `CloudGen Technologies <${process.env.SMTP_USER}>`,
      to,
      cc: cc === false ? undefined : ccList(to),
      subject,
      text,
      html,
    });
    await recordSend({ id, email: to, kind, subject, status: "sent" });
    return { sent: true };
  } catch (error) {
    await recordSend({
      id,
      email: to,
      kind,
      subject,
      status: "failed",
      error: error instanceof Error ? error.message : "send failed",
    });
    return { sent: false, error: error instanceof Error ? error.message : "send failed" };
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

  return {
    status: 200,
    body: {
      ok: true,
      id: stored.id,
      score: stored.score,
      band: stored.band,
      tags: tags ? tags.split(",") : [],
      notified,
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

async function runOutreach() {
  const segment = segmentForDay();
  const limit = dailyLimit(process.env.OUTREACH_DAILY_LIMIT);
  const matching = catalog.filter(
    (item) =>
      item.companyType === segment.companyType &&
      (item.industries || []).includes(segment.industry),
  );
  const poolItems = matching.length ? matching : catalog.filter((item) => item.companyType === segment.companyType);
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

  const sends = [];
  if (process.env.OUTREACH_SEND_ENABLED === "true") {
    let sentCount = 0;
    const prospects = await listProspects();
    for (const prospect of prospects) {
      if (sentCount >= limit) break;
      if (await isUnsubscribed(prospect.email)) continue;
      if (await sentToday(prospect.email)) continue;
      if (prospect.last_contacted_at) {
        const age = Date.now() - new Date(prospect.last_contacted_at).getTime();
        if (age < 14 * 86_400_000) continue;
      }
      const copy = outreachCopy(prospect, unsubUrl(prospect.email));
      const result = await deliver({
        to: prospect.email,
        subject: copy.subject,
        text: copy.text,
        html: copy.html,
        kind: "outreach",
      });
      sends.push({ email: prospect.email, ...result });
      if (result.sent || result.queued) {
        await markContacted(prospect.email);
        await scheduleFollowup(prospect.email, "outreach", "day3", 3);
        await scheduleFollowup(prospect.email, "outreach", "day7", 7);
        sentCount += 1;
      }
    }
  }

  return {
    ok: true,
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
    });
    await setFollowupStatus(item.id, sent.sent ? "sent" : sent.queued ? "queued" : "failed");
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
  return {
    ok: true,
    mailConfigured: mailReady(),
    outreachSendEnabled: process.env.OUTREACH_SEND_ENABLED === "true",
    inboundNurtureEnabled: process.env.INBOUND_NURTURE_ENABLED === "true",
    counts: await counts(),
    segment: segmentForDay(),
  };
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://leads");
    if (req.method === "GET" && url.pathname === "/health") {
      return send(res, 200, { ok: true, service: "cloudgen-leads" });
    }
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
    if (req.method === "POST" && url.pathname === "/followups/run") {
      return send(res, 200, await runFollowups());
    }
    if (req.method === "POST" && url.pathname === "/reports/daily") {
      return send(res, 200, await sendDailyReport());
    }
    if (req.method === "GET" && url.pathname === "/status") {
      return send(res, 200, await status());
    }
    return send(res, 404, { ok: false, error: "Not found" });
  } catch (error) {
    console.error(error);
    return send(res, 500, { ok: false, error: error instanceof Error ? error.message : "Server error" });
  }
});

await migrate();
server.listen(PORT, "0.0.0.0", () => {
  console.log(`cloudgen-leads listening on ${PORT}`);
  retryFailedSalesAlerts().catch((error) => {
    console.error("[leads] sales alert retry failed", error);
  });
});

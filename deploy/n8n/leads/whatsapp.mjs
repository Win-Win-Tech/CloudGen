/**
 * WhatsApp pipeline used by the n8n workflows.
 * Extracts public audience numbers, sends introductions, follows up interested
 * prospects, schedules demo reminders, and answers frequent questions.
 */

import { randomUUID } from "node:crypto";

const SITE = (process.env.CLOUDGEN_SITE_URL || "https://www.cloudgentechnologies.com").replace(/\/$/, "");
const SALES_PHONE = "+91 82483 59796";
const OWN_NUMBER = "918248359796";

const memory = {
  audience: [],
  sends: [],
  optouts: new Set(),
  contacts: new Map(),
  reminders: [],
  followups: [],
};

function token() {
  return process.env.WHATSAPP_TOKEN?.trim() || process.env.WHATSAPP_ACCESS_TOKEN?.trim() || "";
}

function phoneNumberId() {
  return process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || "";
}

export function whatsappConfigured() {
  return Boolean(token() && phoneNumberId());
}

export function whatsappSendEnabled() {
  return process.env.WHATSAPP_SEND_ENABLED?.trim().toLowerCase() === "true";
}

function outreachTemplate() {
  return process.env.WHATSAPP_OUTREACH_TEMPLATE?.trim() || "";
}

function demoTemplate() {
  return process.env.WHATSAPP_DEMO_TEMPLATE?.trim() || "";
}

function templateParamCount(name, fallback) {
  const raw = Number(process.env[name] || fallback);
  if (!Number.isFinite(raw)) return fallback;
  return Math.min(10, Math.max(0, Math.round(raw)));
}

function templateLanguages() {
  const primary = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en_US";
  return [...new Set([primary, "en_US", "en", "en_IN", "en_GB"])];
}

export function whatsappBlockers() {
  const blockers = [];
  if (!token()) blockers.push("WHATSAPP_TOKEN is missing");
  if (!phoneNumberId()) blockers.push("WHATSAPP_PHONE_NUMBER_ID is missing");
  if (!whatsappSendEnabled()) blockers.push("WHATSAPP_SEND_ENABLED is not true");
  if (!outreachTemplate()) blockers.push("WHATSAPP_OUTREACH_TEMPLATE is missing");
  if (!demoTemplate()) blockers.push("WHATSAPP_DEMO_TEMPLATE is missing");
  return blockers;
}

function retryableWhatsAppError(error) {
  return /template|language|translation|13200|131047|24 hour|re-engagement|not configured|turned off|required for this message|rate limit|temporar|timeout|ECONN|fetch failed/i.test(
    String(error || ""),
  );
}

function recipientDigits(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function dailyLimit() {
  const raw = Number(process.env.WHATSAPP_OUTREACH_DAILY_LIMIT || 20);
  if (!Number.isFinite(raw)) return 20;
  return Math.min(50, Math.max(1, Math.round(raw)));
}

function hostOf(website) {
  try {
    return new URL(website).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function placeForPhone(country, website, organization) {
  const hint = `${organization || ""} ${website || ""} ${country || ""}`.toLowerCase();
  if (
    /\b(usa|united states|los angeles|new york|nyc|atlanta|austin|chicago|houston|dallas|miami|seattle|boston|san francisco|california|texas|florida|arizona)\b/.test(
      hint,
    )
  ) {
    return "united states";
  }
  if (/\b(canada|toronto|vancouver|ontario)\b/.test(hint) || hostOf(website).endsWith(".ca")) return "canada";
  const host = hostOf(website);
  if (host.endsWith(".in") || host.endsWith(".co.in")) return "india";
  if (host.endsWith(".uk") || host.endsWith(".co.uk")) return "united kingdom";
  if (host.endsWith(".us")) return "united states";
  if (host.endsWith(".au") || host.endsWith(".com.au")) return "australia";
  if (host.endsWith(".nz") || host.endsWith(".co.nz")) return "new zealand";
  if (host.endsWith(".ae")) return "united arab emirates";
  if (host.endsWith(".sg")) return "singapore";
  return String(country || "").toLowerCase();
}

function usableWhatsAppNumber(digits) {
  if (digits.length < 10 || digits.length > 15) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  if (digits === OWN_NUMBER || digits.endsWith(OWN_NUMBER.slice(-10))) return false;
  if (digits.startsWith("91")) return /^91[6-9]\d{9}$/.test(digits);
  if (digits.startsWith("44")) return /^447\d{9}$/.test(digits);
  if (digits.startsWith("971")) return /^9715\d{8}$/.test(digits);
  if (digits.startsWith("61")) return /^614\d{8}$/.test(digits);
  if (digits.startsWith("1")) {
    return (
      /^1[2-9]\d{9}$/.test(digits) &&
      !/^1(800|833|844|855|866|877|888)/.test(digits) &&
      digits.slice(4, 7) !== "555"
    );
  }
  if (digits.startsWith("966")) return /^9665\d{8}$/.test(digits);
  if (digits.startsWith("27")) return /^27[6-8]\d{8}$/.test(digits);
  if (digits.startsWith("353")) return /^3538\d{8}$/.test(digits);
  return digits.length >= 11;
}

export function normalizeAudiencePhone(raw, country, website, organization) {
  const trimmed = String(raw || "")
    .trim()
    .replaceAll("%2B", "+")
    .replaceAll("%2b", "+");
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("00") || digits.startsWith("00")) digits = digits.replace(/^00/, "");
  if (!digits || /^(\d)\1+$/.test(digits)) return "";
  if (digits === OWN_NUMBER || digits.endsWith(OWN_NUMBER.slice(-10))) return "";

  const international = trimmed.startsWith("+") || trimmed.startsWith("00");
  const place = placeForPhone(country, website, organization);
  const india = !place || place.includes("india");
  const northAmerica =
    place.includes("united states") || place.includes("usa") || place.includes("canada") || place.includes("america");
  const britain = place.includes("united kingdom") || place === "uk" || place.includes("england");
  const emirates = place.includes("united arab emirates") || place.includes("dubai") || place.includes("uae");
  const australia = place.includes("australia");
  const singapore = place.includes("singapore");

  if (!international && digits.length === 10 && /^[2-5]/.test(digits)) {
    digits = `1${digits}`;
  } else if (
    !international &&
    digits.length === 12 &&
    digits.startsWith("91") &&
    (northAmerica || /^[2-5]/.test(digits.slice(2)))
  ) {
    digits = `1${digits.slice(2)}`;
  } else if (!international && digits.length === 10) {
    if (northAmerica) digits = `1${digits}`;
    else if (india && /^[6-9]/.test(digits)) digits = `91${digits}`;
    else if (britain && digits.startsWith("7")) digits = `44${digits}`;
    else if (australia && digits.startsWith("0")) digits = `61${digits.slice(1)}`;
    else if (emirates && digits.startsWith("0")) digits = `971${digits.slice(1)}`;
    else return "";
  } else if (!international && digits.length === 11 && digits.startsWith("0")) {
    const national = digits.slice(1);
    if (digits.startsWith("07") && (britain || !/^[6-9]/.test(national))) digits = `44${national}`;
    else if (india && /^[6-9]/.test(national)) digits = `91${national}`;
    else if (britain) digits = `44${national}`;
    else if (australia) digits = `61${national}`;
    else if (emirates) digits = `971${national}`;
    else return "";
  } else if (!international && singapore && digits.length === 8) {
    digits = `65${digits}`;
  } else if (!international && australia && digits.length === 9 && digits.startsWith("4")) {
    digits = `61${digits}`;
  } else if (!international && emirates && digits.length === 9 && digits.startsWith("5")) {
    digits = `971${digits}`;
  }

  if (digits.length === 11 && digits.startsWith("07")) digits = `44${digits.slice(1)}`;
  if (!usableWhatsAppNumber(digits)) return "";
  return digits;
}

export function extractAudiencePhones(html, country, website, organization) {
  const text = String(html || "")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&#43;", "+")
    .replaceAll("%2B", "+")
    .replaceAll("%2b", "+")
    .replaceAll("%20", " ");
  const candidates = [];
  const patterns = [
    /(?:wa\.me\/|api\.whatsapp\.com\/send\?phone=|whatsapp\.com\/send\?phone=)(\+?\d[\d\s-]{8,18}\d)/gi,
    /tel:(\+?[\d\s().-]{8,22})/gi,
    /(?:whatsapp|mobile|phone|call us|tel)[^0-9+]{0,24}(\+?\d[\d\s().-]{8,20}\d)/gi,
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const phone = normalizeAudiencePhone(match[1] || "", country, website, organization);
      if (phone && !candidates.includes(phone)) candidates.push(phone);
    }
  }
  return candidates;
}

function preferAudiencePhone(phones) {
  return (
    phones.find(
      (phone) =>
        phone.startsWith("91") || phone.startsWith("447") || phone.startsWith("9715") || phone.startsWith("614"),
    ) ||
    phones[0] ||
    ""
  );
}

async function fetchPage(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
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
    return (await response.text()).slice(0, 350_000);
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

function contactUrls(website) {
  try {
    const parsed = new URL(website);
    const urls = [parsed.toString()];
    for (const path of ["/contact", "/contact-us", "/contactus"]) {
      const next = `${parsed.origin}${path}`;
      if (!urls.includes(next)) urls.push(next);
    }
    return urls;
  } catch {
    return [];
  }
}

export async function migrateWhatsApp(client) {
  if (!client) return;
  await client.query(`
    CREATE TABLE IF NOT EXISTS cg_whatsapp_audience (
      phone TEXT PRIMARY KEY,
      organization TEXT,
      website TEXT,
      country TEXT,
      source TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cg_whatsapp_sends (
      id TEXT PRIMARY KEY,
      phone TEXT NOT NULL,
      organization TEXT,
      kind TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL,
      error TEXT,
      provider_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS cg_whatsapp_sends_phone_idx ON cg_whatsapp_sends (phone);
    CREATE TABLE IF NOT EXISTS cg_whatsapp_optouts (
      phone TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cg_whatsapp_contacts (
      phone TEXT PRIMARY KEY,
      organization TEXT,
      full_name TEXT,
      interested BOOLEAN NOT NULL DEFAULT FALSE,
      last_inbound TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cg_whatsapp_reminders (
      id TEXT PRIMARY KEY,
      phone TEXT NOT NULL,
      full_name TEXT,
      organization TEXT,
      interest TEXT,
      kind TEXT NOT NULL,
      message TEXT NOT NULL,
      send_at TIMESTAMPTZ NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cg_whatsapp_followups (
      id TEXT PRIMARY KEY,
      phone TEXT NOT NULL,
      organization TEXT,
      step TEXT NOT NULL,
      message TEXT NOT NULL,
      due_at TIMESTAMPTZ NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE cg_whatsapp_reminders ADD COLUMN IF NOT EXISTS error TEXT;
    ALTER TABLE cg_whatsapp_followups ADD COLUMN IF NOT EXISTS error TEXT;
  `);
}

function introduction(organization) {
  const name = String(organization || "").trim() || "your team";
  return [
    `Hello ${name},`,
    "",
    "This is CloudGen Technologies. SmartPatrol helps security and facility teams with face biometric attendance, QR checkpoint patrols, visitor passes, and ANPR gate control.",
    "",
    `Solutions and brochure: ${SITE}/solutions`,
    `Demo videos: ${SITE}/campaigns`,
    `Book a demo: ${SITE}/demo`,
    "",
    `Reply STOP to stop these WhatsApp messages. Questions: ${SALES_PHONE}`,
  ].join("\n");
}

function brochureMessage(organization) {
  const name = String(organization || "").trim() || "your team";
  return [
    `Hello ${name},`,
    "",
    "Sharing the SmartPatrol brochure and demo videos, as requested.",
    `Solutions: ${SITE}/solutions`,
    `Demo videos: ${SITE}/campaigns`,
    `Book a demo: ${SITE}/demo`,
    "",
    `Reply STOP to stop these WhatsApp messages. Questions: ${SALES_PHONE}`,
  ].join("\n");
}

async function recordSend(client, row) {
  if (!client) {
    memory.sends.push({ ...row, created_at: new Date().toISOString() });
    return;
  }
  await client.query(
    `INSERT INTO cg_whatsapp_sends (id, phone, organization, kind, message, status, error, provider_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [row.id, row.phone, row.organization, row.kind, row.message, row.status, row.error || null, row.provider_id || null],
  );
}

async function postWhatsApp(payload) {
  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId()}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return {
      ok: false,
      error: body?.error?.error_data?.details || body?.error?.message || `WhatsApp send failed (${response.status})`,
    };
  }
  return { ok: true, id: body?.messages?.[0]?.id || null };
}

async function sendWhatsApp(to, text, templateName, templateParams, options = {}) {
  if (!whatsappConfigured()) return { ok: false, queued: true, error: "WhatsApp Business API is not configured" };
  if (!whatsappSendEnabled()) return { ok: false, queued: true, error: "WhatsApp sending is turned off" };
  const recipient = recipientDigits(to);
  if (!recipient) return { ok: false, error: "WhatsApp recipient phone is invalid" };
  const template = String(templateName || "").trim();
  const allowText = Boolean(options.allowText);
  if (!template && !allowText) {
    return { ok: false, queued: true, error: "Approved WhatsApp template is required for this message" };
  }

  if (template) {
    const count = Number.isFinite(options.paramCount) ? options.paramCount : (templateParams || []).length;
    const params = (templateParams || []).slice(0, count).map((value) => String(value || "-").slice(0, 120));
    let last = { ok: false, error: "WhatsApp template send failed" };
    for (const language of templateLanguages()) {
      const payload = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipient,
        type: "template",
        template: {
          name: template,
          language: { code: language },
          ...(params.length
            ? {
                components: [
                  {
                    type: "body",
                    parameters: params.map((value) => ({ type: "text", text: value || "-" })),
                  },
                ],
              }
            : {}),
        },
      };
      last = await postWhatsApp(payload);
      if (last.ok) return last;
      if (!/does not exist|translation|132001|language/i.test(last.error || "")) return last;
    }
    return last;
  }

  return postWhatsApp({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipient,
    type: "text",
    text: { preview_url: true, body: text },
  });
}

async function inCustomerWindow(client, phone) {
  if (!client) {
    const contact = memory.contacts.get(phone);
    const stamp = contact?.last_inbound_at || contact?.updated_at;
    return Boolean(contact?.last_inbound && stamp && Date.now() - Date.parse(stamp) < 24 * 60 * 60 * 1000);
  }
  const result = await client.query(
    `SELECT phone FROM cg_whatsapp_contacts
     WHERE phone = $1 AND last_inbound IS NOT NULL AND updated_at > NOW() - INTERVAL '24 hours'
     LIMIT 1`,
    [phone],
  );
  return result.rowCount > 0;
}

async function deliverMessage(client, { phone, organization, kind, message, templateName, templateParams, allowText, paramCount }) {
  const result = await sendWhatsApp(phone, message, templateName, templateParams, { allowText, paramCount });
  const status = result.ok ? "sent" : result.queued ? "queued" : "failed";
  await recordSend(client, {
    id: randomUUID(),
    phone,
    organization,
    kind,
    message,
    status,
    error: result.error,
    provider_id: result.id,
  });
  if (result.ok) await new Promise((resolve) => setTimeout(resolve, 700));
  return { status, error: result.error, retryable: !result.ok && (result.queued || retryableWhatsAppError(result.error)) };
}

async function optedOut(client, phone) {
  if (!client) return memory.optouts.has(phone);
  const result = await client.query(`SELECT phone FROM cg_whatsapp_optouts WHERE phone = $1`, [phone]);
  return result.rowCount > 0;
}

async function alreadySent(client, phone, kind) {
  if (!client) {
    return memory.sends.some((row) => row.phone === phone && row.kind === kind && row.status === "sent");
  }
  const result = await client.query(
    `SELECT id FROM cg_whatsapp_sends WHERE phone = $1 AND kind = $2 AND status = 'sent' LIMIT 1`,
    [phone, kind],
  );
  return result.rowCount > 0;
}

async function sentToday(client, kind) {
  if (!client) {
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    return memory.sends.filter((row) => row.kind === kind && row.status === "sent" && row.created_at >= start.toISOString())
      .length;
  }
  const result = await client.query(
    `SELECT COUNT(*)::int AS count FROM cg_whatsapp_sends
     WHERE kind = $1 AND status = 'sent'
       AND created_at >= ((NOW() AT TIME ZONE 'Asia/Kolkata')::date AT TIME ZONE 'Asia/Kolkata')`,
    [kind],
  );
  return result.rows[0]?.count || 0;
}

async function saveAudience(client, row) {
  if (!client) {
    if (!memory.audience.some((item) => item.phone === row.phone)) memory.audience.push(row);
    return;
  }
  await client.query(
    `INSERT INTO cg_whatsapp_audience (phone, organization, website, country, source)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (phone) DO UPDATE SET organization = EXCLUDED.organization, website = EXCLUDED.website`,
    [row.phone, row.organization, row.website, row.country, row.source],
  );
}

async function listAudience(client) {
  if (!client) return memory.audience;
  const result = await client.query(
    `SELECT phone, organization, website, country FROM cg_whatsapp_audience ORDER BY created_at DESC LIMIT 200`,
  );
  return result.rows;
}

function rotatingCatalog(catalog) {
  const rows = catalog.filter((item) => item.website);
  if (!rows.length) return [];
  const day = Math.floor(Date.now() / 86_400_000);
  const order = ["emea", "us", "apac", "india"];
  const buckets = order.map((region) => {
    const group = rows.filter((item) => (item.region || "india") === region);
    if (!group.length) return [];
    const start = (day * 3) % group.length;
    return group.map((_, index) => group[(start + index) % group.length]);
  });
  const slice = [];
  let added = true;
  while (slice.length < Math.min(24, rows.length) && added) {
    added = false;
    for (const bucket of buckets) {
      const next = bucket.shift();
      if (!next) continue;
      slice.push(next);
      added = true;
      if (slice.length >= 24) break;
    }
  }
  return slice;
}

async function phoneFromWebsite(target) {
  for (const url of contactUrls(target.website)) {
    const html = await fetchPage(url);
    if (!html) continue;
    const phone = preferAudiencePhone(
      extractAudiencePhones(html, target.country, target.website, target.organization),
    );
    if (phone) return phone;
  }
  return "";
}

export async function extractAudience(client, catalog) {
  const targets = rotatingCatalog(catalog || []);
  let scanned = 0;
  let extracted = 0;
  const found = [];
  for (let i = 0; i < targets.length; i += 4) {
    const batch = targets.slice(i, i + 4);
    const phones = await Promise.all(
      batch.map(async (target) => {
        scanned += 1;
        const phone = await phoneFromWebsite(target);
        return { target, phone };
      }),
    );
    for (const item of phones) {
      if (!item.phone) continue;
      extracted += 1;
      await saveAudience(client, {
        phone: item.phone,
        organization: item.target.organization,
        website: item.target.website,
        country: item.target.country,
        source: "website",
      });
      found.push({ organization: item.target.organization, phone: item.phone });
    }
  }
  return { ok: true, scanned, extracted, found: found.map((row) => ({ organization: row.organization, phone: row.phone })) };
}

export async function sendAudienceIntroductions(client) {
  const audience = await listAudience(client);
  const limit = dailyLimit();
  let remaining = Math.max(0, limit - (await sentToday(client, "introduction")));
  let sent = 0;
  let queued = 0;
  let failed = 0;
  let skipped = 0;
  const results = [];
  const canSend = whatsappConfigured() && whatsappSendEnabled();

  for (const row of audience) {
    if (canSend && remaining <= 0) break;
    if (!canSend && queued >= limit) break;
    if ((await optedOut(client, row.phone)) || (await alreadySent(client, row.phone, "introduction"))) {
      skipped += 1;
      continue;
    }
    const sessionOpen = await inCustomerWindow(client, row.phone);
    const holdReason = !whatsappConfigured()
      ? "WhatsApp Business API is not configured"
      : !whatsappSendEnabled()
        ? "WhatsApp sending is turned off"
        : !outreachTemplate() && !sessionOpen
          ? "Approved WhatsApp template is required for this message"
          : "";
    if (holdReason) {
      const queuedToday = !client
        ? memory.sends.some(
            (item) =>
              item.phone === row.phone &&
              item.kind === "introduction" &&
              item.status === "queued" &&
              item.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10),
          )
        : (
            await client.query(
              `SELECT id FROM cg_whatsapp_sends
               WHERE phone = $1 AND kind = 'introduction' AND status = 'queued'
                 AND created_at >= ((NOW() AT TIME ZONE 'Asia/Kolkata')::date AT TIME ZONE 'Asia/Kolkata')
               LIMIT 1`,
              [row.phone],
            )
          ).rowCount > 0;
      if (!queuedToday) {
        await recordSend(client, {
          id: randomUUID(),
          phone: row.phone,
          organization: row.organization,
          kind: "introduction",
          message: introduction(row.organization),
          status: "queued",
          error: holdReason,
        });
      }
      queued += 1;
      results.push({ organization: row.organization, status: "queued", error: holdReason });
      continue;
    }
    const delivered = await deliverMessage(client, {
      phone: row.phone,
      organization: row.organization,
      kind: "introduction",
      message: introduction(row.organization),
      templateName: outreachTemplate(),
      templateParams: [row.organization || "your team", `${SITE}/solutions`, `${SITE}/demo`],
      allowText: sessionOpen,
      paramCount: templateParamCount("WHATSAPP_OUTREACH_TEMPLATE_PARAMS", 3),
    });
    if (delivered.status === "sent") {
      sent += 1;
      remaining -= 1;
    } else if (delivered.status === "queued" || delivered.retryable) queued += 1;
    else failed += 1;
    results.push({ organization: row.organization, status: delivered.status, error: delivered.error });
  }

  return {
    ok: failed === 0,
    sent,
    queued,
    failed,
    skipped,
    limit,
    sendEnabled: canSend,
    blockers: whatsappBlockers(),
    results,
  };
}

export async function emailWhatsAppDigest(client, deliver) {
  const summary = await whatsappStatus(client);
  const lines = [
    "CloudGen n8n WhatsApp pipeline",
    "",
    `Audience numbers stored: ${summary.audience}`,
    `Introductions sent: ${summary.introductionsSent}`,
    `Messages queued: ${summary.queued}`,
    `Failed: ${summary.failed}`,
    `Opted out: ${summary.optouts}`,
    `Pending demo reminders: ${summary.pendingReminders}`,
    `Pending follow-ups: ${summary.pendingFollowups}`,
    `Sending enabled: ${summary.sendEnabled ? "yes" : "no"}`,
    ...(summary.blockers?.length ? ["", "Send blockers:", ...summary.blockers.map((item) => `- ${item}`)] : []),
    "",
    SITE,
  ];
  const result = await deliver({
    to: process.env.LEAD_INBOX || "sales@cloudgentechnologies.com",
    subject: `Daily WhatsApp pipeline · ${summary.introductionsSent} sent · ${summary.queued} queued`,
    text: lines.join("\n"),
    html: `<pre style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px">${lines.join("\n")}</pre>`,
    kind: "whatsapp-digest",
  });
  return { ok: true, summary, digest: result };
}

function parsePreferredDemoAt(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  const withTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) ? `${raw}:00` : raw;
  const iso = /Z$|[+-]\d{2}:\d{2}$/.test(withTime) ? withTime : `${withTime}+05:30`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function formatIst(value) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(value);
}

function recipientPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return "";
}

async function insertReminder(client, row) {
  if (!client) {
    memory.reminders.push(row);
    return;
  }
  await client.query(
    `INSERT INTO cg_whatsapp_reminders
      (id, phone, full_name, organization, interest, kind, message, send_at, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'scheduled')`,
    [row.id, row.phone, row.full_name, row.organization, row.interest, row.kind, row.message, row.send_at],
  );
}

export async function scheduleDemoReminders(client, lead) {
  if (!lead || (lead.kind !== "demo" && lead.kind !== "demo-test")) return { scheduled: 0 };
  const phone = recipientPhone(lead.phone);
  if (!phone) return { scheduled: 0 };
  const name = String(lead.fullName || "").trim().split(/\s+/)[0] || "there";
  const organization = String(lead.organization || "").trim() || "your team";
  const interest = String(lead.interest || "").trim() || "SmartPatrol";
  const preferred = parsePreferredDemoAt(lead.preferredDemoAt);
  const now = new Date();
  const rows = [];
  const add = (kind, message, sendAt) => {
    rows.push({
      id: randomUUID(),
      phone,
      full_name: lead.fullName || name,
      organization,
      interest,
      kind,
      message,
      send_at: sendAt.toISOString(),
      status: "scheduled",
    });
  };

  if (preferred) {
    const when = `${formatIst(preferred)} IST`;
    add(
      "booking_confirm",
      `Hi ${name}, your SmartPatrol demo for ${organization} is booked for ${when}. We will remind you before the walkthrough. Reply here or call ${SALES_PHONE} if you need to change the time.`,
      now,
    );
    const dayBefore = new Date(preferred.getTime() - 24 * 60 * 60 * 1000);
    if (dayBefore.getTime() > now.getTime() + 5 * 60 * 1000) {
      add(
        "reminder_day_before",
        `Hi ${name}, this is a reminder that your SmartPatrol demo for ${organization} is scheduled for ${when}. Reply YES to confirm, or tell us a better time.`,
        dayBefore,
      );
    }
    const hourBefore = new Date(preferred.getTime() - 60 * 60 * 1000);
    if (hourBefore.getTime() > now.getTime() + 5 * 60 * 1000) {
      add(
        "reminder_hour_before",
        `Hi ${name}, your SmartPatrol demo for ${organization} starts in about an hour, at ${when}. See you then. ${SITE}/demo`,
        hourBefore,
      );
    }
  } else {
    add(
      "booking_confirm",
      `Hi ${name}, we received your SmartPatrol demo request for ${organization}. We will remind you to confirm a walkthrough time. Reply here or call ${SALES_PHONE}.`,
      now,
    );
    add(
      "reminder_confirm_slot",
      `Hi ${name}, following up on your SmartPatrol demo request for ${organization}. Reply with a preferred time and we will confirm the walkthrough.`,
      new Date(now.getTime() + 24 * 60 * 60 * 1000),
    );
    add(
      "reminder_confirm_slot_followup",
      `Hi ${name}, a reminder to book your SmartPatrol demo for ${organization}. Share a convenient time and we will schedule the walkthrough. ${SITE}/demo`,
      new Date(now.getTime() + 72 * 60 * 60 * 1000),
    );
  }

  for (const row of rows) await insertReminder(client, row);
  const processed = await processDueReminders(client);
  return { scheduled: rows.length, processed };
}

async function dueReminders(client) {
  const now = new Date().toISOString();
  if (!client) {
    return memory.reminders.filter(
      (row) =>
        row.send_at <= now &&
        (row.status === "scheduled" ||
          row.status === "awaiting_whatsapp" ||
          row.status === "queued" ||
          (row.status === "failed" && retryableWhatsAppError(row.error))),
    );
  }
  const result = await client.query(
    `SELECT * FROM cg_whatsapp_reminders
     WHERE send_at <= NOW()
       AND (
         status IN ('scheduled', 'awaiting_whatsapp', 'queued')
         OR (status = 'failed' AND COALESCE(error, '') ~* 'template|language|translation|13200|131047|24 hour|re-engagement|not configured|turned off|required for this message|rate limit|temporar|timeout|ECONN|fetch failed')
       )
     ORDER BY send_at ASC
     LIMIT 40`,
  );
  return result.rows;
}

async function setReminderStatus(client, id, status, error = null) {
  if (!client) {
    const row = memory.reminders.find((item) => item.id === id);
    if (row) {
      row.status = status;
      row.error = error;
    }
    return;
  }
  await client.query(`UPDATE cg_whatsapp_reminders SET status = $2, error = $3 WHERE id = $1`, [id, status, error]);
}

export async function processDueReminders(client) {
  const due = await dueReminders(client);
  let sent = 0;
  let queued = 0;
  let failed = 0;
  for (const row of due) {
    if (await optedOut(client, row.phone)) {
      await setReminderStatus(client, row.id, "opted_out");
      continue;
    }
    const sessionOpen = await inCustomerWindow(client, row.phone);
    if (!whatsappConfigured() || !whatsappSendEnabled() || (!demoTemplate() && !sessionOpen)) {
      const reason = !whatsappConfigured()
        ? "WhatsApp Business API is not configured"
        : !whatsappSendEnabled()
          ? "WhatsApp sending is turned off"
          : "Approved WhatsApp template is required for this message";
      await setReminderStatus(client, row.id, "awaiting_whatsapp", reason);
      queued += 1;
      continue;
    }
    const delivered = await deliverMessage(client, {
      phone: row.phone,
      organization: row.organization,
      kind: row.kind,
      message: row.message,
      templateName: demoTemplate(),
      templateParams: [
        String(row.full_name || "there").split(/\s+/)[0],
        row.organization || "your team",
        row.kind,
        row.interest || "SmartPatrol",
      ],
      allowText: sessionOpen,
      paramCount: templateParamCount("WHATSAPP_DEMO_TEMPLATE_PARAMS", 4),
    });
    const status = delivered.status === "sent" ? "sent" : delivered.retryable ? "awaiting_whatsapp" : "failed";
    await setReminderStatus(client, row.id, status, delivered.error || null);
    if (delivered.status === "sent") sent += 1;
    else if (status === "awaiting_whatsapp") queued += 1;
    else failed += 1;
  }
  return { ok: true, processed: due.length, sent, queued, failed };
}

async function saveContact(client, phone, patch) {
  if (!client) {
    const current = memory.contacts.get(phone) || { phone, interested: false };
    memory.contacts.set(phone, { ...current, ...patch, phone, last_inbound_at: new Date().toISOString() });
    return;
  }
  await client.query(
    `INSERT INTO cg_whatsapp_contacts (phone, organization, full_name, interested, last_inbound, updated_at)
     VALUES ($1,$2,$3,$4,$5,NOW())
     ON CONFLICT (phone) DO UPDATE SET
       organization = COALESCE(EXCLUDED.organization, cg_whatsapp_contacts.organization),
       full_name = COALESCE(EXCLUDED.full_name, cg_whatsapp_contacts.full_name),
       interested = cg_whatsapp_contacts.interested OR EXCLUDED.interested,
       last_inbound = EXCLUDED.last_inbound,
       updated_at = NOW()`,
    [phone, patch.organization || null, patch.full_name || null, Boolean(patch.interested), patch.last_inbound || null],
  );
}

async function scheduleFollowup(client, phone, organization, step, hours) {
  const due = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
  const message = brochureMessage(organization);
  if (!client) {
    if (memory.followups.some((row) => row.phone === phone && row.step === step && row.status === "pending")) return;
    memory.followups.push({
      id: randomUUID(),
      phone,
      organization,
      step,
      message,
      due_at: due,
      status: "pending",
    });
    return;
  }
  const existing = await client.query(
    `SELECT id FROM cg_whatsapp_followups WHERE phone = $1 AND step = $2 AND status = 'pending' LIMIT 1`,
    [phone, step],
  );
  if (existing.rowCount) return;
  await client.query(
    `INSERT INTO cg_whatsapp_followups (id, phone, organization, step, message, due_at, status)
     VALUES ($1,$2,$3,$4,$5,$6,'pending')`,
    [randomUUID(), phone, organization, step, message, due],
  );
}

export async function processDueFollowups(client) {
  const now = new Date().toISOString();
  const due = !client
    ? memory.followups.filter(
        (row) =>
          row.due_at <= now &&
          (row.status === "pending" ||
            row.status === "queued" ||
            (row.status === "failed" && retryableWhatsAppError(row.error))),
      )
    : (
        await client.query(
          `SELECT * FROM cg_whatsapp_followups
           WHERE due_at <= NOW()
             AND (
               status IN ('pending', 'queued')
               OR (status = 'failed' AND COALESCE(error, '') ~* 'template|language|translation|13200|131047|24 hour|re-engagement|not configured|turned off|required for this message|rate limit|temporar|timeout|ECONN|fetch failed')
             )
           ORDER BY due_at ASC
           LIMIT 40`,
        )
      ).rows;
  let sent = 0;
  let queued = 0;
  let failed = 0;
  for (const row of due) {
    if (await optedOut(client, row.phone)) {
      row.status = "opted_out";
      if (client) await client.query(`UPDATE cg_whatsapp_followups SET status = 'opted_out' WHERE id = $1`, [row.id]);
      continue;
    }
    const sessionOpen = await inCustomerWindow(client, row.phone);
    if (!whatsappConfigured() || !whatsappSendEnabled() || (!outreachTemplate() && !sessionOpen)) {
      queued += 1;
      continue;
    }
    const delivered = await deliverMessage(client, {
      phone: row.phone,
      organization: row.organization,
      kind: `followup_${row.step}`,
      message: row.message,
      templateName: outreachTemplate(),
      templateParams: [row.organization || "your team", `${SITE}/solutions`, `${SITE}/demo`],
      allowText: sessionOpen,
      paramCount: templateParamCount("WHATSAPP_OUTREACH_TEMPLATE_PARAMS", 3),
    });
    const status = delivered.status === "sent" ? "sent" : delivered.retryable ? "pending" : "failed";
    row.status = status;
    row.error = delivered.error || null;
    if (client) {
      await client.query(`UPDATE cg_whatsapp_followups SET status = $2, error = $3 WHERE id = $1`, [
        row.id,
        status,
        delivered.error || null,
      ]);
    }
    if (delivered.status === "sent") sent += 1;
    else if (status === "pending") queued += 1;
    else failed += 1;
  }
  return { ok: true, processed: due.length, sent, queued, failed };
}

function ruleFaq(text) {
  const value = text.toLowerCase();
  if (/price|pricing|cost|quote|how much/.test(value)) {
    return `SmartPatrol package prices depend on the solution and country. Current monthly and annual prices are at ${SITE}/pricing. Annual billing charges 10 months, so the last 2 months are free. Reply DEMO to book a walkthrough.`;
  }
  if (/brochure|video|campaign/.test(value)) {
    return `SmartPatrol brochure pages are at ${SITE}/solutions and demo videos are at ${SITE}/campaigns.`;
  }
  if (/demo|book|walkthrough/.test(value)) {
    return `You can book a SmartPatrol demo at ${SITE}/demo. Share a preferred time and the team will confirm it.`;
  }
  if (/attend|face|biometric/.test(value)) {
    return `Face biometric attendance records staff presence without a shared device PIN. Details: ${SITE}/solutions/face-biometric-attendance`;
  }
  if (/visitor/.test(value)) {
    return `Visitor management issues visitor passes and keeps a site entry record. Details: ${SITE}/solutions/visitor-management-system`;
  }
  if (/patrol|checkpoint|guard/.test(value)) {
    return `QR checkpoint patrols confirm guard rounds at each checkpoint. Details: ${SITE}/solutions/qr-checkpoint-guard-tour`;
  }
  if (/vehicle|anpr|gate|barrier/.test(value)) {
    return `ANPR gate control reads vehicle plates for site entry. Demo video: ${SITE}/campaigns/anpr-boom-barrier`;
  }
  if (/contact|phone|sales|call/.test(value)) {
    return `CloudGen sales is on ${SALES_PHONE}, or email sales@cloudgentechnologies.com.`;
  }
  if (/smartpatrol|what is|hello|hi\b/.test(value)) {
    return `SmartPatrol is CloudGen Technologies' site operations platform for attendance, patrols, visitors, and vehicle gates. Overview: ${SITE}/solutions`;
  }
  return "";
}

async function aiFaq(text) {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return "";
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content: `Answer as CloudGen Technologies sales support for SmartPatrol. Keep replies under 80 words. SmartPatrol covers face biometric attendance, QR checkpoint patrols, visitor management, and ANPR gate control. Pricing: ${SITE}/pricing. Demo: ${SITE}/demo. Videos: ${SITE}/campaigns. Sales phone: ${SALES_PHONE}. If the question is unrelated, say the sales team will follow up.`,
          },
          { role: "user", content: text.slice(0, 1000) },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return "";
    const body = await response.json();
    return String(body?.choices?.[0]?.message?.content || "").trim();
  } catch {
    return "";
  }
}

function inboundMessages(payload) {
  const body = payload?.body && typeof payload.body === "object" ? payload.body : payload || {};
  return (
    body?.entry?.flatMap((entry) => (entry.changes || []).flatMap((change) => change.value?.messages || [])) || []
  );
}

export async function handleInbound(client, payload) {
  const messages = inboundMessages(payload);
  let optedOutCount = 0;
  let answered = 0;
  let interested = 0;
  for (const message of messages) {
    const phone = String(message.from || "").replace(/\D/g, "");
    const text = String(message.text?.body || "").trim();
    if (!phone || !text) continue;
    if (/^(stop|unsubscribe|opt out|optout)$/i.test(text)) {
      if (!client) memory.optouts.add(phone);
      else await client.query(`INSERT INTO cg_whatsapp_optouts (phone) VALUES ($1) ON CONFLICT DO NOTHING`, [phone]);
      optedOutCount += 1;
      continue;
    }
    const wantsInterest = /\b(yes|interested|demo|price|pricing|details|brochure|video|quote|call me)\b/i.test(text);
    await saveContact(client, phone, { interested: wantsInterest, last_inbound: text.slice(0, 500) });
    if (wantsInterest) {
      interested += 1;
      await scheduleFollowup(client, phone, "your team", "brochure", 24);
      await scheduleFollowup(client, phone, "your team", "check-in", 72);
    }
    const answer = (await aiFaq(text)) || ruleFaq(text);
    if (!answer) continue;
    if (whatsappConfigured() && whatsappSendEnabled() && !(await optedOut(client, phone))) {
      await deliverMessage(client, {
        phone,
        organization: "your team",
        kind: "faq",
        message: answer,
        templateName: "",
        templateParams: [],
        allowText: true,
      });
    } else {
      await recordSend(client, {
        id: randomUUID(),
        phone,
        organization: "your team",
        kind: "faq",
        message: answer,
        status: "queued",
        error: "WhatsApp sending is not enabled",
      });
    }
    answered += 1;
  }
  return { ok: true, received: messages.length, optedOut: optedOutCount, answered, interested };
}

export function verifyWhatsAppWebhook(query) {
  const mode = query?.["hub.mode"] || query?.hub_mode;
  const verify = query?.["hub.verify_token"] || query?.hub_verify_token;
  const challenge = query?.["hub.challenge"] || query?.hub_challenge || "";
  const expected = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (mode === "subscribe" && expected && verify === expected) {
    return { ok: true, challenge: String(challenge) };
  }
  return { ok: false, challenge: "" };
}

export async function whatsappStatus(client) {
  const count = async (sql, fallback) => {
    if (!client) return fallback();
    return Number((await client.query(sql)).rows[0].count);
  };
  return {
    ok: true,
    configured: whatsappConfigured(),
    sendFlag: whatsappSendEnabled(),
    sendEnabled: whatsappConfigured() && whatsappSendEnabled(),
    outreachTemplateSet: Boolean(outreachTemplate()),
    demoTemplateSet: Boolean(demoTemplate()),
    templateLang: process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en_US",
    blockers: whatsappBlockers(),
    audience: await count(`SELECT COUNT(*)::int AS count FROM cg_whatsapp_audience`, () => memory.audience.length),
    introductionsSent: await count(
      `SELECT COUNT(*)::int AS count FROM cg_whatsapp_sends WHERE kind = 'introduction' AND status = 'sent'`,
      () => memory.sends.filter((row) => row.kind === "introduction" && row.status === "sent").length,
    ),
    queued: await count(
      `SELECT COUNT(*)::int AS count FROM cg_whatsapp_sends WHERE status = 'queued'`,
      () => memory.sends.filter((row) => row.status === "queued").length,
    ),
    failed: await count(
      `SELECT COUNT(*)::int AS count FROM cg_whatsapp_sends WHERE status = 'failed'`,
      () => memory.sends.filter((row) => row.status === "failed").length,
    ),
    optouts: await count(`SELECT COUNT(*)::int AS count FROM cg_whatsapp_optouts`, () => memory.optouts.size),
    pendingReminders: await count(
      `SELECT COUNT(*)::int AS count FROM cg_whatsapp_reminders WHERE status IN ('scheduled', 'awaiting_whatsapp', 'queued')`,
      () =>
        memory.reminders.filter((row) => ["scheduled", "awaiting_whatsapp", "queued"].includes(row.status)).length,
    ),
    pendingFollowups: await count(
      `SELECT COUNT(*)::int AS count FROM cg_whatsapp_followups WHERE status IN ('pending', 'queued')`,
      () => memory.followups.filter((row) => row.status === "pending" || row.status === "queued").length,
    ),
  };
}

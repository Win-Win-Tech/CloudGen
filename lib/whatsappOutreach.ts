/**
 * Daily WhatsApp outreach: extract public target-audience numbers and send
 * a SmartPatrol introduction without a manual send step.
 */

import { sql } from "@/lib/db";
import { dailyDigestRecipients, dailyEmailCc, mailConfigured, sendSimpleEmail } from "@/lib/mail";
import { findNewOutreachTargets } from "@/lib/outreachFind";
import { segmentForDay } from "@/lib/outreachSegments";
import { site } from "@/lib/site";
import {
  sendWhatsAppBusinessMessage,
  whatsappBusinessConfigured,
  whatsappSendEnabled,
} from "@/lib/whatsappBusiness";
import { WHATSAPP_NUMBER } from "@/lib/whatsapp";
import { upsertOutreachProspect } from "@/lib/outreachAgent";

type AudienceRow = {
  id: string;
  email: string;
  full_name: string;
  organization: string;
  company_type: string;
  industry: string;
  region: string | null;
  country: string | null;
  phone: string | null;
  website: string | null;
};

export function whatsappOutreachDailyLimit() {
  const raw = Number(process.env.WHATSAPP_OUTREACH_DAILY_LIMIT || 20);
  if (!Number.isFinite(raw)) return 20;
  return Math.min(50, Math.max(1, Math.round(raw)));
}

function hostOf(website?: string | null) {
  if (!website) return "";
  try {
    return new URL(website).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function placeForPhone(country?: string | null, website?: string | null, organization?: string | null) {
  const hint = `${organization || ""} ${website || ""} ${country || ""}`.toLowerCase();
  if (
    /\b(usa|united states|los angeles|new york|nyc|atlanta|austin|chicago|houston|dallas|miami|seattle|boston|san francisco|california|texas|florida|arizona)\b/.test(
      hint,
    )
  ) {
    return "united states";
  }
  if (/\b(canada|toronto|vancouver|ontario)\b/.test(hint) || hostOf(website).endsWith(".ca")) {
    return "canada";
  }
  const host = hostOf(website);
  if (host.endsWith(".in") || host.endsWith(".co.in")) return "india";
  if (host.endsWith(".uk") || host.endsWith(".co.uk")) return "united kingdom";
  if (host.endsWith(".us")) return "united states";
  if (host.endsWith(".ca")) return "canada";
  if (host.endsWith(".au") || host.endsWith(".com.au")) return "australia";
  if (host.endsWith(".nz") || host.endsWith(".co.nz")) return "new zealand";
  if (host.endsWith(".ae")) return "united arab emirates";
  if (host.endsWith(".sg")) return "singapore";
  if (host.endsWith(".my")) return "malaysia";
  if (host.endsWith(".ph")) return "philippines";
  if (host.endsWith(".za") || host.endsWith(".co.za")) return "south africa";
  return (country || "").toLowerCase();
}

function usableWhatsAppNumber(digits: string) {
  if (digits.length < 10 || digits.length > 15) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  if (digits === WHATSAPP_NUMBER || digits.endsWith(WHATSAPP_NUMBER.slice(-10))) return false;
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
  if (digits.startsWith("353")) return /^3538\d{8}$/.test(digits);
  if (digits.startsWith("966")) return /^9665\d{8}$/.test(digits);
  if (digits.startsWith("27")) return /^27[6-8]\d{8}$/.test(digits);
  if (digits.startsWith("353")) return false;
  return digits.length >= 11;
}

function normalizeAudiencePhone(
  raw: string,
  country?: string | null,
  website?: string | null,
  organization?: string | null,
) {
  const trimmed = raw.trim().replaceAll("%2B", "+").replaceAll("%2b", "+");
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("00") || digits.startsWith("00")) digits = digits.replace(/^00/, "");
  if (/^(\d)\1+$/.test(digits)) return "";
  if (digits === WHATSAPP_NUMBER || digits.endsWith(WHATSAPP_NUMBER.slice(-10))) return "";

  const international = trimmed.startsWith("+") || trimmed.startsWith("00");
  const place = placeForPhone(country, website, organization);
  const india = !place || place.includes("india");
  const northAmerica =
    place.includes("united states") ||
    place.includes("usa") ||
    place.includes("canada") ||
    place.includes("america");
  const britain = place.includes("united kingdom") || place === "uk" || place.includes("england");
  const emirates = place.includes("united arab emirates") || place.includes("dubai") || place.includes("uae");
  const australia = place.includes("australia");
  const singapore = place.includes("singapore");

  // A 10-digit number starting 2-5 is a North American number, including when
  // the audience country was defaulted to India.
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
  } else if (!international && digits.length === 11 && digits.startsWith("1") && northAmerica) {
    digits = digits;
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

function preferAudiencePhone(phones: string[]) {
  return (
    phones.find((phone) => phone.startsWith("91") || phone.startsWith("447") || phone.startsWith("9715") || phone.startsWith("614")) ||
    phones[0] ||
    ""
  );
}

export function extractAudiencePhones(
  html: string,
  country?: string | null,
  website?: string | null,
  organization?: string | null,
) {
  const text = html
    .replaceAll("&nbsp;", " ")
    .replaceAll("&#43;", "+")
    .replaceAll("%2B", "+")
    .replaceAll("%2b", "+")
    .replaceAll("%20", " ");
  const candidates: string[] = [];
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

async function fetchPage(url: string) {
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

function contactUrls(website: string) {
  try {
    const parsed = new URL(website);
    const urls = [parsed.toString()];
    const origin = parsed.origin;
    for (const path of ["/contact", "/contact-us", "/contactus"]) {
      const next = `${origin}${path}`;
      if (!urls.includes(next)) urls.push(next);
    }
    return urls.slice(0, 4);
  } catch {
    return [];
  }
}

async function phoneForProspect(row: AudienceRow) {
  if (row.phone) {
    const stored = normalizeAudiencePhone(row.phone, row.country, row.website, row.organization);
    if (stored) {
      if (stored !== row.phone.replace(/\D/g, "")) {
        await sql(`UPDATE outreach_prospects SET phone = $2, updated_at = NOW() WHERE id = $1`, [
          row.id,
          stored,
        ]).catch(() => undefined);
      }
      return stored;
    }
  }
  if (!row.website) return "";
  for (const url of contactUrls(row.website)) {
    const html = await fetchPage(url);
    if (!html) continue;
    const phones = extractAudiencePhones(html, row.country, row.website, row.organization);
    const chosen = preferAudiencePhone(phones);
    if (chosen) {
      await sql(`UPDATE outreach_prospects SET phone = $2, updated_at = NOW() WHERE id = $1`, [
        row.id,
        chosen,
      ]).catch(() => undefined);
      return chosen;
    }
  }
  return "";
}

function introduction(organization: string) {
  const name = organization.trim() || "your team";
  return [
    `Hello ${name},`,
    "",
    `This is ${site.company}. SmartPatrol helps security and facility teams with face biometric attendance, QR checkpoint patrols, visitor passes, and ANPR gate control.`,
    "",
    `Solutions: ${site.url}/solutions`,
    `Demo videos: ${site.url}/campaigns`,
    `Book a demo: ${site.url}/demo`,
    "",
    `Reply STOP to stop these WhatsApp messages. Questions: ${site.phone}`,
  ].join("\n");
}

async function alreadyMessaged(phone: string) {
  const sent = await sql<{ c: string }>(
    `SELECT count(*)::text AS c FROM whatsapp_outreach_sends WHERE phone = $1 AND status = 'sent'`,
    [phone],
  );
  if (Number(sent[0]?.c || 0) > 0) return true;
  const opted = await sql<{ phone: string }>(
    `SELECT phone FROM whatsapp_outreach_optouts WHERE phone = $1 LIMIT 1`,
    [phone],
  );
  return opted.length > 0;
}

async function sentToday() {
  const rows = await sql<{ c: string }>(
    `SELECT count(*)::text AS c FROM whatsapp_outreach_sends
     WHERE status = 'sent'
       AND created_at >= ((NOW() AT TIME ZONE 'Asia/Kolkata')::date AT TIME ZONE 'Asia/Kolkata')`,
  );
  return Number(rows[0]?.c || 0);
}

async function recordSend(input: {
  prospectId: string;
  phone: string;
  organization: string;
  message: string;
  status: string;
  error?: string;
  providerId?: string | null;
}) {
  await sql(
    `INSERT INTO whatsapp_outreach_sends
      (id, prospect_id, phone, organization, message, status, error, provider_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      crypto.randomUUID(),
      input.prospectId,
      input.phone,
      input.organization,
      input.message,
      input.status,
      input.error || null,
      input.providerId || null,
    ],
  );
}

export async function optOutWhatsAppPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return;
  await sql(
    `INSERT INTO whatsapp_outreach_optouts (phone) VALUES ($1) ON CONFLICT (phone) DO NOTHING`,
    [digits],
  );
}

export async function runDailyWhatsAppOutreach() {
  const segment = segmentForDay(new Date());
  const discovered = await findNewOutreachTargets({
    segment,
    sent: new Set<string>(),
    need: 12,
    date: new Date(),
  }).catch(() => ({ found: [] as Array<{
    email: string;
    organization: string;
    companyType: string;
    industry: string;
    region: string;
    country: string;
    website: string;
    contactName: string;
    source: string;
  }> }));

  for (const target of discovered.found) {
    await upsertOutreachProspect({
      email: target.email,
      fullName: target.contactName || "Team",
      organization: target.organization,
      companyType: target.companyType,
      industry: target.industry,
      region: target.region,
      country: target.country,
      website: target.website || undefined,
      source: target.source,
      status: "approved",
      notes: "Daily WhatsApp audience source.",
    }).catch(() => undefined);
  }

  const prospects = await sql<AudienceRow>(
    `SELECT id, email, full_name, organization, company_type, industry, region, country, phone, website
     FROM outreach_prospects
     WHERE status = 'approved'
       AND unsubscribed_at IS NULL
       AND (phone IS NOT NULL OR website IS NOT NULL)
     ORDER BY CASE WHEN company_type = $1 AND industry = $2 THEN 0 ELSE 1 END, updated_at DESC
     LIMIT 40`,
    [segment.companyType, segment.industry],
  );

  const limit = whatsappOutreachDailyLimit();
  const already = await sentToday();
  let remaining = Math.max(0, limit - already);
  const canSend = whatsappBusinessConfigured() && whatsappSendEnabled();
  let extracted = 0;
  let sent = 0;
  let held = 0;
  let failed = 0;
  let skipped = 0;
  const results: Array<{ organization: string; phone: string; status: string; error?: string }> = [];
  const seenPhones = new Set<string>();

  for (const prospect of prospects) {
    if (sent + held >= limit && remaining <= 0 && canSend) break;
    if (canSend && remaining <= 0) break;
    const phone = await phoneForProspect(prospect);
    if (!phone) {
      skipped += 1;
      continue;
    }
    extracted += 1;
    if (seenPhones.has(phone) || (await alreadyMessaged(phone))) {
      skipped += 1;
      continue;
    }
    seenPhones.add(phone);
    const message = introduction(prospect.organization);

    if (!canSend) {
      const queued = await sql<{ c: string }>(
        `SELECT count(*)::text AS c FROM whatsapp_outreach_sends
         WHERE phone = $1 AND status = 'queued'
           AND created_at >= ((NOW() AT TIME ZONE 'Asia/Kolkata')::date AT TIME ZONE 'Asia/Kolkata')`,
        [phone],
      );
      if (Number(queued[0]?.c || 0) === 0) {
        await recordSend({
          prospectId: prospect.id,
          phone,
          organization: prospect.organization,
          message,
          status: "queued",
          error: whatsappBusinessConfigured()
            ? "WhatsApp sending is turned off"
            : "WhatsApp Business API is not configured",
        });
      }
      held += 1;
      results.push({
        organization: prospect.organization,
        phone,
        status: "queued",
        error: "WhatsApp sending is not enabled",
      });
      if (held >= limit) break;
      continue;
    }

    const result = await sendWhatsAppBusinessMessage({
      to: phone,
      text: message,
      templateName: process.env.WHATSAPP_OUTREACH_TEMPLATE?.trim() || "",
      templateParams: [
        prospect.organization,
        `${site.url}/solutions`,
        `${site.url}/demo`,
      ],
    });
    if (result.ok) {
      await recordSend({
        prospectId: prospect.id,
        phone,
        organization: prospect.organization,
        message,
        status: "sent",
        providerId: result.id,
      });
      sent += 1;
      remaining -= 1;
      results.push({ organization: prospect.organization, phone, status: "sent" });
    } else {
      await recordSend({
        prospectId: prospect.id,
        phone,
        organization: prospect.organization,
        message,
        status: "failed",
        error: result.error,
      });
      failed += 1;
      results.push({
        organization: prospect.organization,
        phone,
        status: "failed",
        error: result.error,
      });
    }
    await new Promise((resolve) => setTimeout(resolve, 700));
  }

  let digest: { sent: boolean; provider: string } = { sent: false, provider: "none" };
  if (mailConfigured() && (sent > 0 || held > 0 || failed > 0)) {
    const lines = [
      "CloudGen daily WhatsApp outreach",
      "",
      `Segment: ${segment.label}`,
      `Numbers extracted: ${extracted}`,
      `Sent: ${sent}`,
      `Queued until WhatsApp sending is enabled: ${held}`,
      `Failed: ${failed}`,
      `Skipped: ${skipped}`,
      "",
      ...results.slice(0, 30).map(
        (row) => `- ${row.organization} · ${row.phone} · ${row.status}${row.error ? ` (${row.error})` : ""}`,
      ),
      "",
      site.url,
    ];
    digest = await sendSimpleEmail({
      to: dailyDigestRecipients(process.env.LEAD_INBOX),
      cc: dailyEmailCc(),
      subject: `Daily WhatsApp outreach · ${sent} sent · ${held} queued`,
      text: lines.join("\n"),
      html: `<pre style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.45">${lines
        .join("\n")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")}</pre>`,
    }).catch(() => ({ sent: false as const, provider: "none" as const }));
  }

  return {
    segment: segment.label,
    scanned: prospects.length,
    extracted,
    sent,
    held,
    failed,
    skipped,
    alreadyToday: already,
    limit,
    sendEnabled: canSend,
    results,
    digest,
  };
}

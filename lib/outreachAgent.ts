/**
 * Daily agentic outreach: rotate buyer segments, pick approved prospects,
 * send the complete solution summary (with caps), and email sales a digest.
 */

import { createHash } from "node:crypto";
import { smartPatrolPricingSubject } from "@/lib/emailSubject";
import { sql } from "@/lib/db";
import { dailyEmailCc, mailConfigured, sendSimpleEmail } from "@/lib/mail";
import { canSendSmtp, smtpBudgetStatus } from "@/lib/smtpBudget";
import {
  outreachEmailSignatureHtml,
  outreachEmailSignatureText,
  productPackHtml,
  productPackText,
} from "@/lib/outreachProductPack";
import {
  COMPANY_TYPE_LABELS,
  OUTREACH_SEED_PROSPECTS,
  OUTREACH_SEGMENTS,
  segmentForDay,
  type OutreachSegment,
} from "@/lib/outreachSegments";
import { sendDailyEmailReport } from "@/lib/dailyEmailReport";
import { findNewOutreachTargets } from "@/lib/outreachFind";
import {
  loadOutreachSentLedger,
  normalizeOutreachEmail,
  outreachTodayDebug,
  saveOutreachSentLedger,
} from "@/lib/outreachSentLedger";
import { processDueOutreachFollowups } from "@/lib/outreachFollowups";
import { outreachUnsubscribeUrl } from "@/lib/outreachUnsub";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";
import { isUnsafeOutboundRecipient } from "@/lib/spamGuard";

export {
  outreachUnsubscribeToken,
  outreachUnsubscribeUrl,
  verifyOutreachUnsubscribeToken,
} from "@/lib/outreachUnsub";

export type OutreachProspect = {
  id: string;
  email: string;
  full_name: string;
  title: string | null;
  organization: string;
  company_type: string;
  industry: string;
  region: string | null;
  country: string | null;
  phone: string | null;
  website: string | null;
  source: string;
  status: string;
  notes: string | null;
  last_contacted_at: string | null;
  unsubscribed_at: string | null;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function outreachSendEnabled() {
  return process.env.OUTREACH_SEND_ENABLED?.trim().toLowerCase() === "true";
}

/** Website share: 10 customers/day. Each send also copies sales@, using 20 of the 90 mailbox messages. */
export function outreachDailyLimit() {
  const raw = Number(process.env.OUTREACH_DAILY_LIMIT || "10");
  if (!Number.isFinite(raw) || raw < 0) return 10;
  return Math.min(10, Math.floor(raw));
}

function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] || "there";
}

/** Avoid awkward "Hi Head," when fullName is a role/desk title. */
function professionalGreeting(fullName: string) {
  const cleaned = fullName.trim();
  const first = firstName(cleaned);
  const looksLikeRole =
    !cleaned ||
    first.length <= 2 ||
    /^(head|ops|desk|team|leadership|captain|md|ceo|coo|cso|facility|property|chief|managing|business|corporate|sales|security|enquiry|enquiries)$/i.test(
      first,
    ) ||
    /\b(desk|leadership|team|operations?|officer|manager|director|head)\b/i.test(
      cleaned,
    );
  if (looksLikeRole) return "Dear Team,";
  return `Dear ${first},`;
}

function prospectId(email: string) {
  return createHash("sha256")
    .update(`outreach:${normalizeEmail(email)}`)
    .digest("hex")
    .slice(0, 24);
}

export async function ensureOutreachSeeds() {
  for (const seed of OUTREACH_SEED_PROSPECTS) {
    const id = prospectId(seed.email);
    await sql(
      `INSERT INTO outreach_prospects (
        id, email, full_name, title, organization, company_type, industry,
        region, country, website, source, status, notes
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'seed','pending',$11
      )
      ON CONFLICT (email) DO NOTHING`,
      [
        id,
        normalizeEmail(seed.email),
        seed.fullName,
        seed.title,
        seed.organization,
        seed.companyType,
        seed.industry,
        seed.region,
        seed.country,
        seed.website || null,
        seed.notes ||
          "Seed row — set status=approved and a real email before OUTREACH_SEND_ENABLED.",
      ],
    ).catch(() => undefined);
  }
}

export async function upsertOutreachProspect(input: {
  email: string;
  fullName: string;
  title?: string;
  organization: string;
  companyType: string;
  industry: string;
  region?: string;
  country?: string;
  phone?: string;
  website?: string;
  source?: string;
  status?: "pending" | "approved" | "paused";
  notes?: string;
}) {
  const email = normalizeEmail(input.email);
  if (isUnsafeOutboundRecipient(email)) {
    throw new Error(`Unsafe or blocked outreach email: ${email}`);
  }
  const id = prospectId(email);
  await sql(
    `INSERT INTO outreach_prospects (
      id, email, full_name, title, organization, company_type, industry,
      region, country, phone, website, source, status, notes, updated_at
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,NOW()
    )
    ON CONFLICT (email) DO UPDATE SET
      full_name = EXCLUDED.full_name,
      title = COALESCE(EXCLUDED.title, outreach_prospects.title),
      organization = EXCLUDED.organization,
      company_type = EXCLUDED.company_type,
      industry = EXCLUDED.industry,
      region = COALESCE(EXCLUDED.region, outreach_prospects.region),
      country = COALESCE(EXCLUDED.country, outreach_prospects.country),
      phone = COALESCE(EXCLUDED.phone, outreach_prospects.phone),
      website = COALESCE(EXCLUDED.website, outreach_prospects.website),
      status = COALESCE(EXCLUDED.status, outreach_prospects.status),
      notes = COALESCE(EXCLUDED.notes, outreach_prospects.notes),
      updated_at = NOW()`,
    [
      id,
      email,
      input.fullName,
      input.title || null,
      input.organization,
      input.companyType,
      input.industry,
      input.region || null,
      input.country || null,
      input.phone || null,
      input.website || null,
      input.source || "api",
      input.status || "approved",
      input.notes || null,
    ],
  );
  return id;
}

async function alreadySentToday(email: string) {
  const rows = await sql<{ c: string }>(
    `SELECT count(*)::text AS c FROM outreach_sends
     WHERE lower(email) = $1
       AND created_at >= date_trunc('day', NOW() AT TIME ZONE 'UTC')`,
    [normalizeEmail(email)],
  );
  return Number(rows[0]?.c || 0) > 0;
}

async function alreadySentEver(email: string, sent: Set<string>) {
  if (sent.has(normalizeOutreachEmail(email))) return true;
  const rows = await sql<{ c: string }>(
    `SELECT count(*)::text AS c FROM outreach_sends
     WHERE lower(email) = $1 AND status = 'sent'`,
    [normalizeEmail(email)],
  ).catch(() => [{ c: "0" }]);
  return Number(rows[0]?.c || 0) > 0;
}

async function pickProspectsForSegment(
  segment: OutreachSegment,
  limit: number,
  sent: Set<string>,
  preferred: string[],
): Promise<OutreachProspect[]> {
  const matched = await sql<OutreachProspect>(
    `SELECT * FROM outreach_prospects
     WHERE status = 'approved'
       AND unsubscribed_at IS NULL
       AND last_contacted_at IS NULL
     ORDER BY created_at DESC
     LIMIT 80`,
  );

  const rank = new Map(preferred.map((email, index) => [normalizeEmail(email), index]));
  const pool = [...matched].sort((a, b) => {
    const left = rank.get(normalizeEmail(a.email)) ?? 1000;
    const right = rank.get(normalizeEmail(b.email)) ?? 1000;
    return left - right;
  });
  const seen = new Set<string>();
  const out: OutreachProspect[] = [];
  for (const p of pool) {
    const email = normalizeEmail(p.email);
    if (!rank.has(email) && preferred.length) continue;
    if (seen.has(email)) continue;
    if (isUnsafeOutboundRecipient(email)) continue;
    if (await alreadySentEver(email, sent)) continue;
    if (await alreadySentToday(email)) continue;
    seen.add(email);
    out.push(p);
    if (out.length >= limit) break;
  }
  void segment;
  return out;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildOutreachEmail(opts: {
  prospect: Pick<
    OutreachProspect,
    "full_name" | "organization" | "title" | "email" | "country"
  >;
  segment: OutreachSegment;
}) {
  const greeting = professionalGreeting(opts.prospect.full_name);
  const role = opts.prospect.title || opts.segment.role;
  const org =
    opts.prospect.organization ||
    COMPANY_TYPE_LABELS[opts.segment.companyType];
  const unsub = outreachUnsubscribeUrl(opts.prospect.email);
  const subject = smartPatrolPricingSubject(org);

  const text = [
    greeting,
    "",
    `This is Ravi from ${site.company}. Writing to the ${role} team at ${org}${opts.prospect.country ? ` in ${opts.prospect.country}` : ""} about digitizing attendance, patrol proof, visitor passes and ANPR gate control with ${site.product}.`,
    "",
    opts.segment.pain,
    opts.segment.angle,
    "",
    `${site.product} solution summary:`,
    productPackText(),
    "",
    "Reply with your site count or preferred demo slot, or book here:",
    absoluteUrl("/demo"),
    "",
    outreachEmailSignatureText(),
    "",
    `Unsubscribe: ${unsub}`,
  ].join("\n");

  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;line-height:1.55;color:#1a1f2c;max-width:640px">
    <p>${escapeHtml(greeting)}</p>
    <p>This is Ravi from <strong>${escapeHtml(site.company)}</strong>. Writing to the
    <strong>${escapeHtml(role)}</strong> team at <strong>${escapeHtml(org)}</strong>
    about digitizing attendance, patrol proof, visitor passes and ANPR gate control with
    <strong>${escapeHtml(site.product)}</strong>${opts.prospect.country ? ` for sites in ${escapeHtml(opts.prospect.country)}` : ""}.</p>
    <p>${escapeHtml(opts.segment.pain)} ${escapeHtml(opts.segment.angle)}</p>
    <p><strong>${escapeHtml(site.product)}</strong> solution summary:</p>
    ${productPackHtml()}
    <p style="margin-top:16px">Reply with your site count or preferred demo slot, or
      <a href="${escapeHtml(absoluteUrl("/demo"))}">book a free demo</a>.</p>
    ${outreachEmailSignatureHtml()}
    <p style="margin-top:20px;padding-top:12px;border-top:1px solid #d9e2ec;color:#5c6b7a;font-size:12px">
      <a href="${escapeHtml(unsub)}">Unsubscribe from outreach emails</a>
    </p>
  </div>`;

  return { subject, text, html };
}

export function buildSegmentSuggestionEmail(segment: OutreachSegment) {
  const subject = smartPatrolPricingSubject(segment.label);
  const text = [
    "SMART PATROL — daily outreach agent",
    `Segment: ${segment.label}`,
    `Pain: ${segment.pain}`,
    `Angle: ${segment.angle}`,
    "",
    "Suggested find queries (LinkedIn / directories / associations):",
    ...segment.searchHints.map((h) => `• ${h}`),
    "",
    "Auto-find loads public B2B catalog contacts for this segment (OUTREACH_AUTO_FIND, default on).",
    "You can still import more via POST /api/outreach/prospects (Bearer CRON_SECRET).",
    "",
    "Set OUTREACH_SEND_ENABLED=true to auto-send to approved prospects (daily cap).",
    "",
    "Email pack preview (complete solution summary):",
    productPackText(),
    "",
    outreachEmailSignatureText(),
  ].join("\n");

  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;line-height:1.5;color:#1a1f2c;max-width:640px">
    <h2 style="margin:0 0 8px">Daily outreach agent</h2>
    <p style="margin:0 0 12px;color:#5c6b7a">${escapeHtml(segment.label)}</p>
    <p><strong>Pain:</strong> ${escapeHtml(segment.pain)}<br/>
    <strong>Angle:</strong> ${escapeHtml(segment.angle)}</p>
    <p><strong>Find queries</strong></p>
    <ul>${segment.searchHints.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
    <p style="font-size:13px;color:#5c6b7a">
      Catalog auto-find is on by default. Keep <code>OUTREACH_SEND_ENABLED=true</code>.
      Daily volume defaults to 10 new addresses (OUTREACH_DAILY_LIMIT, max 10)
      so Hostinger SMTP stays under the plan cap. Add more with
      <code>POST /api/outreach/prospects</code>.
    </p>
    ${productPackHtml()}
    ${outreachEmailSignatureHtml()}
  </div>`;

  return { subject, text, html };
}

async function logSend(opts: {
  prospectId?: string | null;
  email: string;
  segmentKey: string;
  subject: string;
  status: string;
  error?: string;
  provider?: string;
  kind?: "initial" | "followup";
  stepKey?: string;
  organization?: string | null;
  fullName?: string | null;
}) {
  await sql(
    `INSERT INTO outreach_sends (
      id, prospect_id, email, segment_key, subject, status, error, provider,
      kind, step_key, organization, full_name
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      crypto.randomUUID(),
      opts.prospectId || null,
      normalizeEmail(opts.email),
      opts.segmentKey,
      opts.subject,
      opts.status,
      opts.error || null,
      opts.provider || null,
      opts.kind || "initial",
      opts.stepKey || "day0_initial",
      opts.organization || null,
      opts.fullName || null,
    ],
  ).catch(() => undefined);
}

/**
 * Run one daily outreach cycle.
 * - Always seeds templates + emails sales the day's segment + product pack
 * - Auto-finds public B2B catalog contacts for today's segment (OUTREACH_AUTO_FIND)
 * - If OUTREACH_SEND_ENABLED=true, sends to approved prospects up to the daily cap
 */
export async function runOutreachDailyAgent(date = new Date()) {
  await ensureOutreachSeeds();
  const segment = segmentForDay(date);
  const limit = outreachDailyLimit();
  const sendEnabled = outreachSendEnabled();
  const history = await loadOutreachSentLedger();
  const alreadyToday = history.today?.size || 0;
  const istHour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(date),
  );
  const countUnknownLater =
    history.mailboxRequired && !history.todayCountKnown && istHour >= 9;
  const budget = await smtpBudgetStatus().catch(() => null);
  const budgetBlocked = Boolean(budget && budget.bulkRemaining <= 0);
  const remainingToday = countUnknownLater
    ? 0
    : Math.max(
        0,
        Math.min(limit - alreadyToday, budget?.bulkRemaining ?? limit),
      );
  const discover = await findNewOutreachTargets({
    segment,
    sent: history.sent,
    need: Math.max(remainingToday, 1),
    date,
  });
  for (const target of discover.found) {
    await upsertOutreachProspect({
      email: target.email,
      fullName: target.contactName,
      title: segment.role,
      organization: target.organization,
      companyType: target.companyType,
      industry: target.industry,
      region: target.region,
      country: target.country,
      website: target.website || undefined,
      source: target.source,
      status: "approved",
      notes: "New daily target. Addresses already emailed are excluded.",
    }).catch(() => undefined);
  }
  const results: Array<{
    email: string;
    status: string;
    error?: string;
  }> = [];

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  let rateLimited = false;
  const historyBlocked = false;
  const mailboxNote =
    history.mailboxRequired && !history.mailboxRead
      ? history.error || "Sales mailbox history could not be read"
      : "";

  if (historyBlocked) {
    skipped += 1;
    results.push({
      email: "(history)",
      status: "skipped",
      error:
        history.error ||
        "Previous outreach history could not be confirmed, so no repeat-risk sends were made",
    });
  } else if (sendEnabled && mailConfigured() && remainingToday > 0) {
    const prospects = await pickProspectsForSegment(
      segment,
      remainingToday,
      history.sent,
      discover.found.map((target) => target.email),
    );
    if (!prospects.length) {
      skipped += 1;
      results.push({
        email: "(none)",
        status: "skipped",
        error: "No approved prospects eligible for today's segment",
      });
    }
    for (const prospect of prospects) {
      if (history.sent.has(normalizeOutreachEmail(prospect.email))) {
        skipped += 1;
        results.push({
          email: prospect.email,
          status: "skipped",
          error: "Already emailed",
        });
        continue;
      }
      const pack = buildOutreachEmail({ prospect, segment });
      const smtpOk = await canSendSmtp("bulk");
      if (!smtpOk.ok) {
        skipped += 1;
        rateLimited = true;
        results.push({
          email: prospect.email,
          status: "skipped",
          error: smtpOk.reason,
        });
        break;
      }
      try {
        const mail = await sendSimpleEmail({
          to: prospect.email,
          cc: dailyEmailCc(),
          subject: pack.subject,
          text: pack.text,
          html: pack.html,
          priority: "bulk",
          kind: "outreach-initial",
        });
        if (mail.sent) {
          sent += 1;
          await sql(
            `UPDATE outreach_prospects
             SET last_contacted_at = NOW(), updated_at = NOW()
             WHERE id = $1`,
            [prospect.id],
          );
          await logSend({
            prospectId: prospect.id,
            email: prospect.email,
            segmentKey: segment.key,
            subject: pack.subject,
            status: "sent",
            provider: mail.provider,
            kind: "initial",
            stepKey: "day0_initial",
            organization: prospect.organization,
            fullName: prospect.full_name,
          });
          history.sent.add(normalizeOutreachEmail(prospect.email));
          history.today.add(normalizeOutreachEmail(prospect.email));
          results.push({ email: prospect.email, status: "sent" });
        } else {
          failed += 1;
          await logSend({
            prospectId: prospect.id,
            email: prospect.email,
            segmentKey: segment.key,
            subject: pack.subject,
            status: "failed",
            error: "mail not sent",
            provider: mail.provider,
            kind: "initial",
            stepKey: "day0_initial",
            organization: prospect.organization,
            fullName: prospect.full_name,
          });
          results.push({
            email: prospect.email,
            status: "failed",
            error: "mail not sent",
          });
        }
      } catch (err) {
        failed += 1;
        const error = err instanceof Error ? err.message : "send failed";
        await logSend({
          prospectId: prospect.id,
          email: prospect.email,
          segmentKey: segment.key,
          subject: pack.subject,
          status: "failed",
          error,
          kind: "initial",
          stepKey: "day0_initial",
          organization: prospect.organization,
          fullName: prospect.full_name,
        });
          results.push({ email: prospect.email, status: "failed", error });
          if (/ratelimit|rate limit|451/i.test(error)) {
            rateLimited = true;
            break;
          }
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 900));
    } else if (sendEnabled && mailConfigured() && remainingToday === 0) {
    skipped += 1;
    results.push({
      email: "(none)",
      status: "skipped",
      error: countUnknownLater
        ? "Today's outreach count could not be confirmed, so this later run did not send another batch"
        : budgetBlocked
          ? "SMTP bulk budget has no room left for more outreach today"
          : `Today's ${limit} outreach addresses have already been emailed`,
    });
  } else if (!sendEnabled) {
    skipped += 1;
    results.push({
      email: "(disabled)",
      status: "skipped",
      error: "OUTREACH_SEND_ENABLED is not true — digest only",
    });
  }

  await saveOutreachSentLedger(history.sent, {
    notify: sent > 0 && !rateLimited,
    today: history.today,
  });

  const followups = await processDueOutreachFollowups(
    Math.max(limit, 5),
  ).catch((err: unknown) => ({
    processed: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
    results: [] as Array<{
      email: string;
      step: string;
      status: string;
      error?: string;
      sentAt?: string;
    }>,
    error: err instanceof Error ? err.message : "follow-up processing failed",
  }));

  let digest: { sent: boolean; provider: string } = {
    sent: false,
    provider: "none",
  };
  if (mailConfigured() && sent > 0 && !rateLimited) {
    const report = await sendDailyEmailReport({
      dateKey: new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
      }).format(date),
      segmentLabel: segment.label,
      outreachSent: sent,
      outreachFailed: failed,
      followupsSent: followups.sent,
      followupsFailed: followups.failed,
      deliveries: [
        ...(mailboxNote
          ? [{ email: "(mailbox)", status: "note", error: mailboxNote }]
          : []),
        ...results.map((row) => ({
          email: row.email,
          status: row.status,
          error: row.error,
        })),
      ],
      copiedTo: dailyEmailCc(),
    });
    digest = report.mail;
  }

  return {
    dateKey: date.toISOString().slice(0, 10),
    segment: {
      key: segment.key,
      label: segment.label,
      companyType: segment.companyType,
      industry: segment.industry,
      role: segment.role,
      searchHints: segment.searchHints,
    },
    discover,
    sendEnabled,
    limit,
    alreadyToday,
    remainingToday,
    rateLimited,
    mailboxRead: history.mailboxRead,
    todayCountKnown: history.todayCountKnown,
    todayDebug: outreachTodayDebug(),
    sent,
    failed,
    skipped,
    results,
    followups,
    digest,
    segmentCount: OUTREACH_SEGMENTS.length,
  };
}

export async function unsubscribeOutreach(email: string) {
  await sql(
    `UPDATE outreach_prospects
     SET unsubscribed_at = NOW(), status = 'paused', updated_at = NOW()
     WHERE lower(email) = $1`,
    [normalizeEmail(email)],
  );
}

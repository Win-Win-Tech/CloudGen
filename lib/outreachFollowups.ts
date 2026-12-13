/**
 * Outreach follow-up sequence (day 3 + day 7) with scheduled CRM dates.
 */

import { sql } from "@/lib/db";
import { smartPatrolPricingSubject } from "@/lib/emailSubject";
import type { OutreachProspect } from "@/lib/outreachAgent";
import { outreachUnsubscribeUrl } from "@/lib/outreachUnsub";
import {
  outreachEmailSignatureHtml,
  outreachEmailSignatureText,
  productPackHtml,
  productPackText,
} from "@/lib/outreachProductPack";
import { segmentForDay, type OutreachSegment } from "@/lib/outreachSegments";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";
import { dailyEmailCc, mailConfigured, sendSimpleEmail } from "@/lib/mail";
import { isUnsafeOutboundRecipient } from "@/lib/spamGuard";

export const OUTREACH_FOLLOWUP_STEPS = [
  { key: "day3_checkin", delayDays: 3, label: "Day 3 check-in" },
  { key: "day7_value", delayDays: 7, label: "Day 7 value follow-up" },
] as const;

export type OutreachFollowupStepKey =
  (typeof OUTREACH_FOLLOWUP_STEPS)[number]["key"];

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] || "there";
}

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

export function buildOutreachFollowupEmail(opts: {
  prospect: Pick<
    OutreachProspect,
    "full_name" | "organization" | "title" | "email"
  >;
  stepKey: OutreachFollowupStepKey;
  segment: OutreachSegment;
}) {
  const greeting = professionalGreeting(opts.prospect.full_name);
  const org = opts.prospect.organization || "your team";
  const unsub = outreachUnsubscribeUrl(opts.prospect.email);

  if (opts.stepKey === "day3_checkin") {
    const subject = smartPatrolPricingSubject(org);
    const text = [
      greeting,
      "",
      `Following up on my note about ${site.product} for ${org}.`,
      "Happy to share a 15-minute demo covering attendance, QR patrol, visitor passes and ANPR gates — with clear subscription pricing.",
      "",
      `Book a slot: ${absoluteUrl("/demo")}`,
      "Or reply with your site count and preferred time.",
      "",
      outreachEmailSignatureText(),
      "",
      `Unsubscribe: ${unsub}`,
    ].join("\n");
    const html = `
      <div style="font-family:Segoe UI,Arial,sans-serif;line-height:1.55;color:#1a1f2c;max-width:640px">
        <p>${escapeHtml(greeting)}</p>
        <p>Following up on my note about <strong>${escapeHtml(site.product)}</strong> for
        <strong>${escapeHtml(org)}</strong>.</p>
        <p>Happy to share a 15-minute demo covering attendance, QR patrol, visitor passes and ANPR gates — with clear subscription pricing.</p>
        <p><a href="${escapeHtml(absoluteUrl("/demo"))}">Book a free demo</a> or reply with your site count and preferred time.</p>
        ${outreachEmailSignatureHtml()}
        <p style="margin-top:20px;padding-top:12px;border-top:1px solid #d9e2ec;color:#5c6b7a;font-size:12px">
          <a href="${escapeHtml(unsub)}">Unsubscribe from outreach emails</a>
        </p>
      </div>`;
    return { subject, text, html };
  }

  const subject = smartPatrolPricingSubject(org);
  const text = [
    greeting,
    "",
    `Quick reminder from ${site.company}: ${site.product} is available on a clear monthly/annual subscription for security and facility teams.`,
    "",
    productPackText(),
    "",
    `Free demo: ${absoluteUrl("/demo")}`,
    "",
    outreachEmailSignatureText(),
    "",
    `Unsubscribe: ${unsub}`,
  ].join("\n");
  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;line-height:1.55;color:#1a1f2c;max-width:640px">
      <p>${escapeHtml(greeting)}</p>
      <p>Quick reminder from <strong>${escapeHtml(site.company)}</strong>:
      <strong>${escapeHtml(site.product)}</strong> is available on a clear monthly/annual subscription
      for security and facility teams.</p>
      ${productPackHtml()}
      <p style="margin-top:16px"><a href="${escapeHtml(absoluteUrl("/demo"))}">Book a free demo</a></p>
      ${outreachEmailSignatureHtml()}
      <p style="margin-top:20px;padding-top:12px;border-top:1px solid #d9e2ec;color:#5c6b7a;font-size:12px">
        <a href="${escapeHtml(unsub)}">Unsubscribe from outreach emails</a>
      </p>
    </div>`;
  return { subject, text, html };
}

export async function enqueueOutreachFollowups(opts: {
  prospectId: string;
  email: string;
  fullName: string;
  organization: string;
  fromDate?: Date;
}) {
  const email = normalizeEmail(opts.email);
  if (isUnsafeOutboundRecipient(email)) return;
  const base = opts.fromDate || new Date();

  for (const step of OUTREACH_FOLLOWUP_STEPS) {
    const due = new Date(base);
    due.setUTCDate(due.getUTCDate() + step.delayDays);
    await sql(
      `INSERT INTO outreach_followups (
        id, prospect_id, email, organization, full_name, step_key, due_at, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,'scheduled')
      ON CONFLICT (email, step_key) DO NOTHING`,
      [
        crypto.randomUUID(),
        opts.prospectId,
        email,
        opts.organization,
        opts.fullName,
        step.key,
        due.toISOString(),
      ],
    ).catch(() => undefined);
  }
}

export async function processDueOutreachFollowups(limit = 10) {
  if (!mailConfigured()) {
    return { processed: 0, sent: 0, failed: 0, skipped: 0, results: [] as Array<{
      email: string;
      step: string;
      status: string;
      error?: string;
      sentAt?: string;
    }> };
  }

  const due = await sql<{
    id: string;
    prospect_id: string | null;
    email: string;
    organization: string | null;
    full_name: string | null;
    step_key: string;
  }>(
    `SELECT id, prospect_id, email, organization, full_name, step_key
     FROM outreach_followups
     WHERE status = 'scheduled' AND due_at <= NOW()
     ORDER BY due_at ASC
     LIMIT $1`,
    [limit],
  );

  const segment = segmentForDay(new Date());
  const results: Array<{
    email: string;
    step: string;
    status: string;
    error?: string;
    sentAt?: string;
  }> = [];
  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const row of due) {
    const email = normalizeEmail(row.email);
    const prospectRows = row.prospect_id
      ? await sql<OutreachProspect>(
          `SELECT * FROM outreach_prospects WHERE id = $1 LIMIT 1`,
          [row.prospect_id],
        )
      : await sql<OutreachProspect>(
          `SELECT * FROM outreach_prospects WHERE lower(email) = $1 LIMIT 1`,
          [email],
        );
    const prospect = prospectRows[0];
    if (!prospect || prospect.unsubscribed_at || prospect.status === "paused") {
      skipped += 1;
      await sql(
        `UPDATE outreach_followups SET status = 'skipped', error = $2 WHERE id = $1`,
        [row.id, "prospect unavailable or unsubscribed"],
      );
      results.push({
        email,
        step: row.step_key,
        status: "skipped",
        error: "prospect unavailable",
      });
      continue;
    }

    const stepKey = row.step_key as OutreachFollowupStepKey;
    if (!OUTREACH_FOLLOWUP_STEPS.some((s) => s.key === stepKey)) {
      skipped += 1;
      await sql(
        `UPDATE outreach_followups SET status = 'skipped', error = $2 WHERE id = $1`,
        [row.id, "unknown step"],
      );
      results.push({ email, step: row.step_key, status: "skipped", error: "unknown step" });
      continue;
    }

    const pack = buildOutreachFollowupEmail({
      prospect: {
        full_name: prospect.full_name || row.full_name || "there",
        organization: prospect.organization || row.organization || "",
        title: prospect.title,
        email: prospect.email,
      },
      stepKey,
      segment,
    });

    try {
      const mail = await sendSimpleEmail({
        to: prospect.email,
        cc: dailyEmailCc(),
        subject: pack.subject,
        text: pack.text,
        html: pack.html,
      });
      const sendId = crypto.randomUUID();
      const sentAt = new Date().toISOString();
      if (mail.sent) {
        sent += 1;
        await sql(
          `INSERT INTO outreach_sends (
            id, prospect_id, email, segment_key, subject, status, error, provider,
            kind, step_key, organization, full_name
          ) VALUES ($1,$2,$3,$4,$5,'sent',NULL,$6,'followup',$7,$8,$9)`,
          [
            sendId,
            prospect.id,
            normalizeEmail(prospect.email),
            segment.key,
            pack.subject,
            mail.provider,
            stepKey,
            prospect.organization,
            prospect.full_name,
          ],
        ).catch(() => undefined);
        await sql(
          `UPDATE outreach_followups
           SET status = 'sent', send_id = $2, sent_at = $3, error = NULL
           WHERE id = $1`,
          [row.id, sendId, sentAt],
        );
        await sql(
          `UPDATE outreach_prospects
           SET last_contacted_at = NOW(), updated_at = NOW()
           WHERE id = $1`,
          [prospect.id],
        );
        results.push({
          email: prospect.email,
          step: stepKey,
          status: "sent",
          sentAt,
        });
      } else {
        failed += 1;
        await sql(
          `UPDATE outreach_followups
           SET status = 'failed', error = $2 WHERE id = $1`,
          [row.id, "mail not sent"],
        );
        results.push({
          email: prospect.email,
          step: stepKey,
          status: "failed",
          error: "mail not sent",
        });
      }
    } catch (err) {
      failed += 1;
      const error = err instanceof Error ? err.message : "send failed";
      await sql(
        `UPDATE outreach_followups SET status = 'failed', error = $2 WHERE id = $1`,
        [row.id, error],
      );
      results.push({ email: prospect.email, step: stepKey, status: "failed", error });
    }
  }

  return {
    processed: due.length,
    sent,
    failed,
    skipped,
    results,
  };
}

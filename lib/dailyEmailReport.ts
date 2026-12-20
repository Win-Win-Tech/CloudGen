/**
 * Professional daily auto-email CRM report (HTML + text) for sales@.
 */

import { todaysEmailActivity } from "@/lib/emailCrm";
import { smartPatrolPricingSubject } from "@/lib/emailSubject";
import {
  outreachEmailSignatureHtml,
  outreachEmailSignatureText,
} from "@/lib/outreachProductPack";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";
import { dailyDigestRecipients, dailyEmailCc, sendSimpleEmail } from "@/lib/mail";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatIst(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function kindLabel(kind: string | null, step: string | null) {
  if (kind === "followup" || step?.startsWith("day")) {
    return step ? `Follow-up (${step})` : "Follow-up";
  }
  return "Initial outreach";
}

export async function buildDailyEmailReport(opts?: {
  dateKey?: string;
  segmentLabel?: string;
  outreachSent?: number;
  outreachFailed?: number;
  followupsSent?: number;
  followupsFailed?: number;
  deliveries?: Array<{ email: string; status: string; error?: string }>;
  copiedTo?: string[];
}) {
  const activity = await todaysEmailActivity();
  const dateKey =
    opts?.dateKey ||
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

  const recordedInitial = activity.outreachToday.filter(
    (r) =>
      (r.kind || "initial") !== "followup" &&
      (r.subject || "") !== "already sent",
  );
  const deliveryRows = (opts?.deliveries || [])
    .filter((row) => row.email.includes("@"))
    .map((row) => ({
      email: row.email,
      full_name: null,
      organization: null,
      subject: row.error || "Daily outreach",
      status: row.status,
      kind: "initial",
      step_key: "day0_initial",
      created_at: new Date().toISOString(),
    }));
  const initialRows = deliveryRows.length ? deliveryRows : recordedInitial;
  const followupRows = activity.outreachToday.filter(
    (r) => (r.kind || "") === "followup",
  );
  const nurtureRows = activity.nurtureToday;

  const initialSent = initialRows.filter((r) => r.status === "sent").length;
  const followupSent =
    followupRows.filter((r) => r.status === "sent").length +
    nurtureRows.filter((r) => r.status === "sent").length;
  const failed =
    activity.outreachToday.filter((r) => r.status === "failed").length +
    nurtureRows.filter((r) => r.status === "failed").length;

  const subject = smartPatrolPricingSubject(`daily report ${dateKey}`);

  const textLines = [
    "CLOUDGEN TECHNOLOGIES — DAILY AUTO EMAIL REPORT",
    `Date (IST): ${dateKey}`,
    opts?.segmentLabel ? `Today's outreach segment: ${opts.segmentLabel}` : "",
    "",
    "SUMMARY",
    `- Copied to: ${(opts?.copiedTo || ["sales@cloudgentechnologies.com"]).join(", ")}`,
    `- Initial outreach sent: ${opts?.outreachSent ?? initialSent}`,
    `- Follow-up emails sent: ${opts?.followupsSent ?? followupSent}`,
    `- Failed: ${failed}`,
    `- Scheduled upcoming follow-ups: ${activity.upcoming.length}`,
    "",
    "INITIAL OUTREACH (with date)",
    ...(initialRows.length
      ? initialRows.map(
          (r) =>
            `• ${formatIst(String(r.created_at))} · ${r.email} · ${r.organization || "—"} · ${r.status} · ${r.subject || ""}`,
        )
      : ["• None yet today."]),
    ...(opts?.deliveries || [])
      .filter((row) => !row.email.includes("@"))
      .map((row) => `• ${row.email} · ${row.status}${row.error ? ` · ${row.error}` : ""}`),
    "",
    "FOLLOW-UP EMAILS (with date)",
    ...(followupRows.length || nurtureRows.length
      ? [
          ...followupRows.map(
            (r) =>
              `• ${formatIst(String(r.created_at))} · ${r.email} · ${kindLabel(r.kind, r.step_key)} · ${r.status}`,
          ),
          ...nurtureRows.map(
            (r) =>
              `• ${formatIst(String(r.sent_at))} · ${r.email} · Lead nurture (${r.step_key}) · ${r.status}`,
          ),
        ]
      : ["• None yet today."]),
    "",
    "UPCOMING SCHEDULED FOLLOW-UPS",
    ...(activity.upcoming.length
      ? activity.upcoming.map(
          (r) =>
            `• ${formatIst(String(r.due_at))} · ${r.email} · ${r.step_key} · ${r.organization || ""}`,
        )
      : ["• None scheduled."]),
    "",
    `CRM board: ${absoluteUrl("/crm")}`,
    "",
    outreachEmailSignatureText(),
  ].filter(Boolean);

  const rowHtml = (
    rows: Array<{
      when: string;
      email: string;
      org?: string | null;
      detail: string;
      status: string;
    }>,
  ) => {
    if (!rows.length) {
      return `<tr><td colspan="4" style="padding:12px;color:#5c6b7a">None yet today.</td></tr>`;
    }
    return rows
      .map(
        (r) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e8eef4;white-space:nowrap">${escapeHtml(r.when)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e8eef4">
          <strong>${escapeHtml(r.email)}</strong><br/>
          <span style="color:#5c6b7a;font-size:12px">${escapeHtml(r.org || "—")}</span>
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e8eef4;font-size:13px">${escapeHtml(r.detail)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e8eef4">${escapeHtml(r.status)}</td>
      </tr>`,
      )
      .join("");
  };

  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;background:#f4f7fb;padding:24px">
    <div style="max-width:720px;margin:0 auto;background:#ffffff;border:1px solid #d9e2ec;border-radius:12px;overflow:hidden">
      <div style="background:#0b3d2e;color:#fff;padding:22px 24px">
        <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;opacity:0.85">CloudGen Technologies</div>
        <h1 style="margin:6px 0 0;font-size:22px;font-weight:700">Daily Auto Email Report</h1>
        <p style="margin:8px 0 0;opacity:0.9;font-size:14px">${escapeHtml(dateKey)} IST
          ${opts?.segmentLabel ? ` · ${escapeHtml(opts.segmentLabel)}` : ""}</p>
      </div>

      <div style="padding:20px 24px;display:flex;gap:12px;flex-wrap:wrap">
        <p style="width:100%;margin:0 0 8px;font-size:13px;color:#5c6b7a">Copied to ${escapeHtml((opts?.copiedTo || ["sales@cloudgentechnologies.com"]).join(", "))}</p>
        <div style="flex:1;min-width:140px;background:#f0faf5;border:1px solid #cfe8dc;border-radius:10px;padding:14px">
          <div style="font-size:12px;color:#5c6b7a">Initial outreach</div>
          <div style="font-size:26px;font-weight:700;color:#0b6e4f">${opts?.outreachSent ?? initialSent}</div>
        </div>
        <div style="flex:1;min-width:140px;background:#f3f6fb;border:1px solid #d9e2ec;border-radius:10px;padding:14px">
          <div style="font-size:12px;color:#5c6b7a">Follow-ups sent</div>
          <div style="font-size:26px;font-weight:700;color:#1a1f2c">${opts?.followupsSent ?? followupSent}</div>
        </div>
        <div style="flex:1;min-width:140px;background:#fff8f1;border:1px solid #f0d9c2;border-radius:10px;padding:14px">
          <div style="font-size:12px;color:#5c6b7a">Failed</div>
          <div style="font-size:26px;font-weight:700;color:#9a3412">${failed}</div>
        </div>
      </div>

      <div style="padding:0 24px 8px">
        <h2 style="margin:0 0 8px;font-size:16px;color:#1a1f2c">Initial outreach emails</h2>
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead>
            <tr style="background:#f7fafc;text-align:left;color:#5c6b7a">
              <th style="padding:10px 12px">Date / time (IST)</th>
              <th style="padding:10px 12px">Recipient</th>
              <th style="padding:10px 12px">Subject</th>
              <th style="padding:10px 12px">Status</th>
            </tr>
          </thead>
          <tbody>
            ${rowHtml(
              initialRows.map((r) => ({
                when: formatIst(String(r.created_at)),
                email: r.email,
                org: r.organization,
                detail: r.subject || "—",
                status: r.status,
              })),
            )}
          </tbody>
        </table>
      </div>

      <div style="padding:16px 24px 8px">
        <h2 style="margin:0 0 8px;font-size:16px;color:#1a1f2c">Follow-up emails</h2>
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead>
            <tr style="background:#f7fafc;text-align:left;color:#5c6b7a">
              <th style="padding:10px 12px">Date / time (IST)</th>
              <th style="padding:10px 12px">Recipient</th>
              <th style="padding:10px 12px">Type</th>
              <th style="padding:10px 12px">Status</th>
            </tr>
          </thead>
          <tbody>
            ${rowHtml([
              ...followupRows.map((r) => ({
                when: formatIst(String(r.created_at)),
                email: r.email,
                org: r.organization,
                detail: kindLabel(r.kind, r.step_key),
                status: r.status,
              })),
              ...nurtureRows.map((r) => ({
                when: formatIst(String(r.sent_at)),
                email: r.email,
                org: r.organization,
                detail: `Lead nurture (${r.step_key})`,
                status: r.status,
              })),
            ])}
          </tbody>
        </table>
      </div>

      <div style="padding:16px 24px 24px">
        <h2 style="margin:0 0 8px;font-size:16px;color:#1a1f2c">Upcoming scheduled follow-ups</h2>
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead>
            <tr style="background:#f7fafc;text-align:left;color:#5c6b7a">
              <th style="padding:10px 12px">Due (IST)</th>
              <th style="padding:10px 12px">Recipient</th>
              <th style="padding:10px 12px">Step</th>
              <th style="padding:10px 12px">Status</th>
            </tr>
          </thead>
          <tbody>
            ${rowHtml(
              activity.upcoming.map((r) => ({
                when: formatIst(String(r.due_at)),
                email: r.email,
                org: r.organization,
                detail: r.step_key,
                status: r.status,
              })),
            )}
          </tbody>
        </table>
        <p style="margin:16px 0 0;font-size:13px;color:#5c6b7a">
          Open the CRM board:
          <a href="${escapeHtml(absoluteUrl("/crm"))}">${escapeHtml(absoluteUrl("/crm"))}</a>
          (add <code>?key=</code> + <code>CRM_VIEW_SECRET</code> / <code>CRON_SECRET</code>).
        </p>
        ${outreachEmailSignatureHtml()}
      </div>
    </div>
  </div>`;

  return {
    subject,
    text: textLines.join("\n"),
    html,
    stats: {
      dateKey,
      initialSent: opts?.outreachSent ?? initialSent,
      followupSent: opts?.followupsSent ?? followupSent,
      failed,
      upcoming: activity.upcoming.length,
    },
  };
}

export async function sendDailyEmailReport(opts?: {
  dateKey?: string;
  segmentLabel?: string;
  outreachSent?: number;
  outreachFailed?: number;
  followupsSent?: number;
  followupsFailed?: number;
  deliveries?: Array<{ email: string; status: string; error?: string }>;
  copiedTo?: string[];
}) {
  const report = await buildDailyEmailReport(opts);
  const to = dailyDigestRecipients(
    process.env.OUTREACH_DIGEST_TO?.trim() || process.env.CRM_DIGEST_TO,
  );
  const mail = await sendSimpleEmail({
    to,
    cc: dailyEmailCc(),
    subject: report.subject,
    text: report.text,
    html: report.html,
    priority: "bulk",
    kind: "daily-email-report",
  }).catch(() => ({ sent: false as const, provider: "none" as const }));
  return { ...report, mail };
}

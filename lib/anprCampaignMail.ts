import type { AnprCampaignPack } from "@/lib/anprCampaignDaily";
import { anprCampaignContactBlock } from "@/lib/anprCampaignDaily";
import { sendSimpleEmail } from "@/lib/mail";
import { site } from "@/lib/site";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function formatAnprCampaignDigest(
  pack: AnprCampaignPack,
  facebook: { posted: boolean; postId?: string; skipped?: boolean; error?: string },
) {
  const subject = `[ANPR campaign daily] ${pack.dateKey} · ${pack.theme}`;
  const contact = anprCampaignContactBlock();
  const fbStatus = facebook.posted
    ? `Posted to Facebook Page (id: ${facebook.postId})`
    : facebook.skipped
      ? `Facebook auto-post skipped (${facebook.error || "not configured"})`
      : `Facebook auto-post failed (${facebook.error || "unknown error"})`;

  const text = [
    "SMART PATROL — daily ANPR / boom barrier campaign",
    `Date: ${pack.dateKey}`,
    `Theme: ${pack.theme}`,
    "",
    pack.emailHeadline,
    "",
    pack.emailBody,
    "",
    `Campaign video page: ${pack.pageUrl}`,
    `Solution page: ${pack.solutionUrl}`,
    "",
    "Facebook:",
    fbStatus,
    "",
    "Suggested Facebook copy (also used for auto-post when configured):",
    pack.facebookMessage,
    "",
    "—",
    contact,
  ].join("\n");

  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;color:#1a1f2c;line-height:1.5;max-width:720px">
      <p style="margin:0 0 4px;color:#b45309;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase">SMART PATROL</p>
      <h2 style="margin:0 0 8px">Daily ANPR + boom barrier campaign</h2>
      <p style="margin:0 0 16px;color:#5c6b7a">${escapeHtml(pack.dateKey)} · ${escapeHtml(pack.theme)}</p>
      <h3 style="margin:0 0 8px">${escapeHtml(pack.emailHeadline)}</h3>
      <p>${escapeHtml(pack.emailBody)}</p>
      <p>
        <a href="${escapeHtml(pack.pageUrl)}">Campaign video</a>
        &nbsp;·&nbsp;
        <a href="${escapeHtml(pack.solutionUrl)}">Vehicle / ANPR product</a>
      </p>
      <h3 style="margin:20px 0 8px">Facebook</h3>
      <p><strong>${escapeHtml(fbStatus)}</strong></p>
      <pre style="white-space:pre-wrap;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.45;background:#f4f7fb;border:1px solid #d9e2ec;border-radius:8px;padding:12px">${escapeHtml(pack.facebookMessage)}</pre>
      <hr style="border:none;border-top:1px solid #d9e2ec;margin:24px 0" />
      <pre style="white-space:pre-wrap;font-family:Segoe UI,Arial,sans-serif;font-size:13px;line-height:1.5;color:#5c6b7a;margin:0">${escapeHtml(contact)}</pre>
    </div>
  `;

  return { subject, text, html };
}

export async function sendAnprCampaignDigest(
  pack: AnprCampaignPack,
  facebook: { posted: boolean; postId?: string; skipped?: boolean; error?: string },
) {
  const { subject, text, html } = formatAnprCampaignDigest(pack, facebook);
  const to =
    process.env.ANPR_CAMPAIGN_TO?.trim() ||
    process.env.SOCIAL_DIGEST_TO?.trim() ||
    process.env.SEO_DIGEST_TO?.trim() ||
    site.email;
  return sendSimpleEmail({ to, subject, text, html });
}

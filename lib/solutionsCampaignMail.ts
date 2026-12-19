import { smartPatrolPricingSubject } from "@/lib/emailSubject";
import type { FacebookPostResult } from "@/lib/facebookPagePost";
import type { YouTubeUploadResult } from "@/lib/youtubeUpload";
import { dailyDigestRecipients, dailyEmailCc, sendSimpleEmail } from "@/lib/mail";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";
import {
  solutionsCampaignContactBlock,
  type SolutionsCampaignPack,
} from "@/lib/solutionsCampaignDaily";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

type ChannelStatus = {
  facebook: Pick<
    FacebookPostResult,
    "posted" | "postId" | "skipped" | "error" | "kind"
  >;
  youtube: Pick<
    YouTubeUploadResult,
    "posted" | "videoId" | "url" | "skipped" | "error"
  >;
  blogSlug?: string;
};

function facebookStatusLine(facebook: ChannelStatus["facebook"]) {
  if (facebook.posted) {
    return `Posted to Facebook Page (id: ${facebook.postId})`;
  }
  if (facebook.skipped) {
    return `Facebook auto-post skipped (${facebook.error || "not configured"})`;
  }
  return `Facebook auto-post failed (${facebook.error || "unknown error"})`;
}

function youtubeStatusLine(youtube: ChannelStatus["youtube"]) {
  if (youtube.posted) {
    return `Uploaded to YouTube (id: ${youtube.videoId}${youtube.url ? ` · ${youtube.url}` : ""})`;
  }
  if (youtube.skipped) {
    return `YouTube auto-post skipped (${youtube.error || "not configured"})`;
  }
  return `YouTube auto-post failed (${youtube.error || "unknown error"})`;
}

export function formatSolutionsCampaignDigest(
  pack: SolutionsCampaignPack,
  channels: ChannelStatus,
) {
  const subject = smartPatrolPricingSubject(
    `${pack.solution.label} ${pack.region.country.shortName}`,
  );
  const contact = solutionsCampaignContactBlock();
  const fbStatus = facebookStatusLine(channels.facebook);
  const ytStatus = youtubeStatusLine(channels.youtube);

  const text = [
    "SMART PATROL — daily solutions campaign (sequential)",
    `Date: ${pack.dateKey}`,
    `Sequence: Day ${pack.sequenceIndex + 1}/4`,
    `Solution: ${pack.solution.productName}`,
    `Country SEO focus: ${pack.region.country.name} (${pack.region.id.toUpperCase()})`,
    `Country page: ${absoluteUrl(`/regions/${pack.region.country.slug}`)}`,
    `Theme: ${pack.theme}`,
    `Today's video: ${pack.visualId}`,
    `Video URL: ${pack.videoUrl}`,
    `Poster URL: ${pack.posterUrl}`,
    `Campaign page: ${pack.pageUrl}`,
    `Product page: ${pack.solutionUrl}`,
    `Auto blog: ${pack.blogUrl}`,
    "",
    "Facebook / YouTube status:",
    `- ${fbStatus}`,
    `- ${ytStatus}`,
    "",
    "Facebook message:",
    pack.facebookMessage,
    "",
    "YouTube title:",
    pack.youtubeTitle,
    "",
    "Contact:",
    contact,
    "",
    site.url,
  ].join("\n");

  const html = `
  <div style="font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Helvetica,Arial,sans-serif;line-height:1.5;color:#1a1f2c">
    <h2 style="margin:0 0 8px">SmartPatrol daily solutions campaign</h2>
    <p style="margin:0 0 16px;color:#5b6575">Sequential Face → QR Patrol → Visitor → Vehicle · Facebook + YouTube</p>
    <table style="border-collapse:collapse;width:100%;max-width:640px;font-size:14px">
      <tr><td style="padding:6px 0;color:#5b6575">Date</td><td style="padding:6px 0"><strong>${escapeHtml(pack.dateKey)}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#5b6575">Sequence</td><td style="padding:6px 0">Day ${pack.sequenceIndex + 1}/4</td></tr>
      <tr><td style="padding:6px 0;color:#5b6575">Solution</td><td style="padding:6px 0">${escapeHtml(pack.solution.label)}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6575">Country</td><td style="padding:6px 0">${escapeHtml(pack.region.country.name)} (${escapeHtml(pack.region.id.toUpperCase())})</td></tr>
      <tr><td style="padding:6px 0;color:#5b6575">Theme</td><td style="padding:6px 0">${escapeHtml(pack.theme)}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6575">Blog</td><td style="padding:6px 0"><a href="${escapeHtml(pack.blogUrl)}">${escapeHtml(pack.blogSlug)}</a></td></tr>
    </table>
    <p style="margin:16px 0 8px"><img src="${escapeHtml(pack.posterUrl)}" alt="" width="560" style="max-width:100%;border-radius:8px;border:1px solid #e5e9ef" /></p>
    <p style="margin:8px 0"><strong>Facebook:</strong> ${escapeHtml(fbStatus)}<br/>
    <strong>YouTube:</strong> ${escapeHtml(ytStatus)}</p>
    <p style="margin:16px 0 0;white-space:pre-wrap;font-size:13px;color:#5b6575">${escapeHtml(contact)}</p>
  </div>`;

  return { subject, text, html };
}

export async function sendSolutionsCampaignDigest(
  pack: SolutionsCampaignPack,
  channels: ChannelStatus,
) {
  const { subject, text, html } = formatSolutionsCampaignDigest(pack, channels);
  const to = dailyDigestRecipients(
    process.env.SOLUTIONS_CAMPAIGN_TO?.trim() ||
      process.env.ANPR_CAMPAIGN_TO?.trim() ||
      process.env.SOCIAL_DIGEST_TO,
  );
  return sendSimpleEmail({
    to,
    cc: dailyEmailCc(),
    subject,
    text,
    html,
    priority: "bulk",
    kind: "solutions-campaign",
  });
}

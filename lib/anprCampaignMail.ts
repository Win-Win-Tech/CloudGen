import type { AnprCampaignPack } from "@/lib/anprCampaignDaily";
import { anprCampaignContactBlock } from "@/lib/anprCampaignDaily";
import type { FacebookPostResult } from "@/lib/facebookPagePost";
import type { InstagramPostResult } from "@/lib/instagramReelPost";
import type { YouTubeUploadResult } from "@/lib/youtubeUpload";
import type { XPostResult } from "@/lib/xVideoPost";
import { sendSimpleEmail } from "@/lib/mail";
import { site } from "@/lib/site";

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
  instagram: Pick<
    InstagramPostResult,
    "posted" | "mediaId" | "url" | "skipped" | "error" | "kind"
  >;
  youtube: Pick<
    YouTubeUploadResult,
    "posted" | "videoId" | "url" | "skipped" | "error"
  >;
  x: Pick<
    XPostResult,
    "posted" | "tweetId" | "url" | "skipped" | "error" | "kind"
  >;
};

function facebookStatusLine(
  facebook: ChannelStatus["facebook"],
) {
  if (facebook.posted) {
    return `Posted to Facebook Page (id: ${facebook.postId})`;
  }
  if (facebook.skipped) {
    return `Facebook auto-post skipped (${facebook.error || "not configured"})`;
  }
  return `Facebook auto-post failed (${facebook.error || "unknown error"})`;
}

function instagramStatusLine(instagram: ChannelStatus["instagram"]) {
  if (instagram.posted) {
    return `Posted Instagram Reel (id: ${instagram.mediaId}${instagram.url ? ` · ${instagram.url}` : ""})`;
  }
  if (instagram.skipped) {
    return `Instagram auto-post skipped (${instagram.error || "not configured"})`;
  }
  return `Instagram auto-post failed (${instagram.error || "unknown error"})`;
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

function xStatusLine(x: ChannelStatus["x"]) {
  if (x.posted) {
    return `Posted to X / Twitter (id: ${x.tweetId}${x.url ? ` · ${x.url}` : ""})`;
  }
  if (x.skipped) {
    return `X auto-post skipped (${x.error || "not configured"})`;
  }
  return `X auto-post failed (${x.error || "unknown error"})`;
}

export function formatAnprCampaignDigest(
  pack: AnprCampaignPack,
  channels: ChannelStatus,
) {
  const subject = `[ANPR campaign daily] ${pack.dateKey} · ${pack.theme}`;
  const contact = anprCampaignContactBlock();
  const fbStatus = facebookStatusLine(channels.facebook);
  const igStatus = instagramStatusLine(channels.instagram);
  const ytStatus = youtubeStatusLine(channels.youtube);
  const xStatus = xStatusLine(channels.x);

  const text = [
    "SMART PATROL — daily ANPR / boom barrier campaign",
    `Date: ${pack.dateKey}`,
    `Theme: ${pack.theme}`,
    `Today's video: ${pack.visualId}`,
    `Video URL: ${pack.videoUrl}`,
    `Poster URL: ${pack.posterUrl}`,
    "",
    pack.emailHeadline,
    "",
    pack.emailBody,
    "",
    `Campaign page: ${pack.pageUrl}`,
    `Solution page: ${pack.solutionUrl}`,
    "",
    "Facebook:",
    fbStatus,
    ...(channels.facebook.kind ? [`Post type: ${channels.facebook.kind}`] : []),
    "",
    "Instagram:",
    igStatus,
    ...(channels.instagram.kind ? [`Post type: ${channels.instagram.kind}`] : []),
    "",
    "YouTube:",
    ytStatus,
    "",
    "X / Twitter:",
    xStatus,
    ...(channels.x.kind ? [`Post type: ${channels.x.kind}`] : []),
    "",
    "Caption (Facebook / Instagram):",
    pack.facebookMessage,
    "",
    "X caption:",
    pack.xMessage,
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
      <p style="margin:12px 0 8px"><strong>Today's video</strong> · <code>${escapeHtml(pack.visualId)}</code></p>
      <p><img src="${escapeHtml(pack.posterUrl)}" alt="${escapeHtml(pack.visualId)}" width="540" style="max-width:100%;border-radius:12px;border:1px solid #d9e2ec" /></p>
      <p>
        <a href="${escapeHtml(pack.videoUrl)}">Today's MP4</a>
        &nbsp;·&nbsp;
        <a href="${escapeHtml(pack.pageUrl)}">Campaign page</a>
        &nbsp;·&nbsp;
        <a href="${escapeHtml(pack.solutionUrl)}">Vehicle / ANPR product</a>
      </p>
      <h3 style="margin:20px 0 8px">Facebook</h3>
      <p><strong>${escapeHtml(fbStatus)}</strong>${channels.facebook.kind ? ` · ${escapeHtml(channels.facebook.kind)}` : ""}</p>
      <h3 style="margin:20px 0 8px">Instagram</h3>
      <p><strong>${escapeHtml(igStatus)}</strong>${
        channels.instagram.kind ? ` · ${escapeHtml(channels.instagram.kind)}` : ""
      }${
        channels.instagram.url
          ? ` · <a href="${escapeHtml(channels.instagram.url)}">Open Reel</a>`
          : ""
      }</p>
      <h3 style="margin:20px 0 8px">YouTube</h3>
      <p><strong>${escapeHtml(ytStatus)}</strong>${
        channels.youtube.url
          ? ` · <a href="${escapeHtml(channels.youtube.url)}">Open video</a>`
          : ""
      }</p>
      <h3 style="margin:20px 0 8px">X / Twitter</h3>
      <p><strong>${escapeHtml(xStatus)}</strong>${
        channels.x.kind ? ` · ${escapeHtml(channels.x.kind)}` : ""
      }${
        channels.x.url
          ? ` · <a href="${escapeHtml(channels.x.url)}">Open post</a>`
          : ""
      }</p>
      <h3 style="margin:20px 0 8px">Caption (Facebook / Instagram)</h3>
      <pre style="white-space:pre-wrap;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.45;background:#f4f7fb;border:1px solid #d9e2ec;border-radius:8px;padding:12px">${escapeHtml(pack.facebookMessage)}</pre>
      <h3 style="margin:20px 0 8px">X caption</h3>
      <pre style="white-space:pre-wrap;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.45;background:#f4f7fb;border:1px solid #d9e2ec;border-radius:8px;padding:12px">${escapeHtml(pack.xMessage)}</pre>
      <hr style="border:none;border-top:1px solid #d9e2ec;margin:24px 0" />
      <pre style="white-space:pre-wrap;font-family:Segoe UI,Arial,sans-serif;font-size:13px;line-height:1.5;color:#5c6b7a;margin:0">${escapeHtml(contact)}</pre>
    </div>
  `;

  return { subject, text, html };
}

export async function sendAnprCampaignDigest(
  pack: AnprCampaignPack,
  channels: ChannelStatus,
) {
  const { subject, text, html } = formatAnprCampaignDigest(pack, channels);
  const to =
    process.env.ANPR_CAMPAIGN_TO?.trim() ||
    process.env.SOCIAL_DIGEST_TO?.trim() ||
    process.env.SEO_DIGEST_TO?.trim() ||
    site.email;
  return sendSimpleEmail({ to, subject, text, html });
}

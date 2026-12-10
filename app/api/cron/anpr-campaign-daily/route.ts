import { NextResponse } from "next/server";
import { getAnprCampaignPack } from "@/lib/anprCampaignDaily";
import { sendAnprCampaignDigest } from "@/lib/anprCampaignMail";
import {
  facebookPageConfigured,
  postToFacebookPage,
  postVideoToFacebookPage,
} from "@/lib/facebookPagePost";
import {
  linkedInPageConfigured,
  postVideoToLinkedInPage,
} from "@/lib/linkedinPagePost";
import { mailConfigured } from "@/lib/mail";
import {
  uploadVideoToYouTube,
  youtubeUploadConfigured,
} from "@/lib/youtubeUpload";
import { postVideoToX, xPostConfigured } from "@/lib/xVideoPost";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Daily SMART PATROL ANPR / boom barrier campaign.
 * - Rotating short VIDEO (7 pre-built variants)
 * - Posts the same day's video to Facebook Page + YouTube + LinkedIn + X
 * - Emails management the campaign pack + post status
 *
 * Schedule: vercel.json → 10 3 * * * (08:40 IST / 8:40 AM IST)
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pack = getAnprCampaignPack();
  const videoTitle = `SmartPatrol · ${pack.theme}`.slice(0, 100);
  const youtubeTags = pack.hashtags.map((t) => t.replace(/^#/, ""));

  const [facebookRaw, youtube, linkedin, x] = await Promise.all([
    facebookPageConfigured()
      ? postVideoToFacebookPage({
          title: videoTitle,
          description: pack.facebookMessage,
          fileUrl: pack.videoUrl,
        })
      : Promise.resolve({
          configured: false,
          posted: false,
          skipped: true as const,
          kind: "video" as const,
          error: "META_PAGE_ID / META_PAGE_ACCESS_TOKEN not set",
        }),
    youtubeUploadConfigured()
      ? uploadVideoToYouTube({
          title: videoTitle,
          description: [
            pack.facebookMessage,
            "",
            `Campaign: ${pack.pageUrl}`,
            `Product: ${pack.solutionUrl}`,
          ].join("\n"),
          videoUrl: pack.videoUrl,
          tags: youtubeTags,
        })
      : Promise.resolve({
          configured: false,
          posted: false,
          skipped: true as const,
          error:
            "YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET / YOUTUBE_REFRESH_TOKEN not set",
        }),
    linkedInPageConfigured()
      ? postVideoToLinkedInPage({
          title: videoTitle,
          commentary: pack.facebookMessage,
          videoUrl: pack.videoUrl,
        })
      : Promise.resolve({
          configured: false,
          posted: false,
          skipped: true as const,
          kind: "video" as const,
          error:
            "LINKEDIN_ORGANIZATION_ID and LINKEDIN_ACCESS_TOKEN (or refresh trio) not set",
        }),
    xPostConfigured()
      ? postVideoToX({
          text: pack.xMessage,
          videoUrl: pack.videoUrl,
        })
      : Promise.resolve({
          configured: false,
          posted: false,
          skipped: true as const,
          error:
            "X_API_KEY / X_API_SECRET / X_ACCESS_TOKEN / X_ACCESS_TOKEN_SECRET not set",
        }),
  ]);

  let facebook = facebookRaw;

  // Fallback: Facebook link post if video publish fails.
  if (facebook.configured && !facebook.posted && !facebook.skipped) {
    const fallback = await postToFacebookPage({
      message: `${pack.facebookMessage}\n\nWatch today's video: ${pack.videoUrl}`,
      link: pack.pageUrl,
    });
    facebook = {
      ...fallback,
      error: fallback.posted
        ? `Video failed (${facebook.error}); posted link fallback`
        : `Video failed (${facebook.error}); link also failed (${fallback.error})`,
    };
  }

  let mail: { sent: boolean; provider: string } = {
    sent: false,
    provider: "none",
  };
  if (mailConfigured()) {
    mail = await sendAnprCampaignDigest(pack, {
      facebook,
      youtube,
      linkedin,
      x,
    });
  }

  return NextResponse.json({
    ok:
      facebook.posted ||
      youtube.posted ||
      linkedin.posted ||
      x.posted ||
      mail.sent ||
      facebook.skipped === true ||
      youtube.skipped === true ||
      linkedin.skipped === true ||
      x.skipped === true,
    dateKey: pack.dateKey,
    theme: pack.theme,
    visualId: pack.visualId,
    videoUrl: pack.videoUrl,
    posterUrl: pack.posterUrl,
    pageUrl: pack.pageUrl,
    facebook,
    youtube,
    linkedin,
    x,
    mail,
  });
}

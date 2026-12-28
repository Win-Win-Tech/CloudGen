import { NextResponse } from "next/server";
import {
  attachDailyBlogSocialIds,
  ensureTodaysDailyBlog,
} from "@/lib/dailyBlog";
import { absoluteUrl } from "@/lib/seo";
import {
  facebookPageConfigured,
  postToFacebookPage,
  postVideoToFacebookPage,
} from "@/lib/facebookPagePost";
import { mailConfigured } from "@/lib/mail";
import { getSolutionsCampaignPack } from "@/lib/solutionsCampaignDaily";
import { sendSolutionsCampaignDigest } from "@/lib/solutionsCampaignMail";
import {
  uploadVideoToYouTube,
  youtubeUploadConfigured,
} from "@/lib/youtubeUpload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Daily SmartPatrol solutions campaign (sequential).
 * Rotates Face Attendance → QR Patrol → Visitor → Vehicle each day,
 * generates an SEO blog for the day's region (India / APAC / EMEA / US),
 * and posts the same day's campaign video to Facebook Page + YouTube.
 *
 * Schedule: vercel.json → 30 2 * * * (8:00 AM IST)
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const basePack = getSolutionsCampaignPack();
  const blog = await ensureTodaysDailyBlog(new Date(), { source: "solutions-campaign" });
  if (!blog) {
    return NextResponse.json({ ok: false, error: "Daily blog was not created" }, { status: 500 });
  }
  const blogUrl = absoluteUrl(`/blog/${blog.slug}`);
  const pack = {
    ...basePack,
    blogSlug: blog.slug,
    blogUrl,
    facebookMessage: basePack.facebookMessage.replaceAll(basePack.blogUrl, blogUrl),
    youtubeDescription: basePack.youtubeDescription.replaceAll(basePack.blogUrl, blogUrl),
  };
  const youtubeTags = pack.hashtags.map((t) => t.replace(/^#/, ""));

  const [facebookRaw, youtube] = await Promise.all([
    facebookPageConfigured()
      ? postVideoToFacebookPage({
          title: pack.youtubeTitle,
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
          title: pack.youtubeTitle,
          description: pack.youtubeDescription,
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
  ]);

  let facebook = facebookRaw;

  // Fallback: Facebook link post if video publish fails.
  if (facebook.configured && !facebook.posted && !facebook.skipped) {
    const fallback = await postToFacebookPage({
      message: `${pack.facebookMessage}\n\nWatch today's video: ${pack.videoUrl}`,
      link: pack.blogUrl,
    });
    facebook = {
      ...fallback,
      error: fallback.posted
        ? `Video failed (${facebook.error}); posted link fallback`
        : `Video failed (${facebook.error}); link also failed (${fallback.error})`,
    };
  }

  await attachDailyBlogSocialIds({
    slug: blog.slug,
    facebookPostId: "postId" in facebook ? facebook.postId : undefined,
    youtubeVideoId: "videoId" in youtube ? youtube.videoId : undefined,
  }).catch(() => undefined);

  let mail: { sent: boolean; provider: string } = {
    sent: false,
    provider: "none",
  };
  if (mailConfigured()) {
    mail = await sendSolutionsCampaignDigest(pack, {
      facebook,
      youtube,
      blogSlug: blog.slug,
    });
  }

  return NextResponse.json({
    ok:
      facebook.posted ||
      youtube.posted ||
      mail.sent ||
      facebook.skipped === true ||
      youtube.skipped === true,
    dateKey: pack.dateKey,
    sequence: `Day ${pack.sequenceIndex + 1}/4`,
    solutionId: pack.solutionId,
    region: pack.region.id,
    theme: pack.theme,
    visualId: pack.visualId,
    videoUrl: pack.videoUrl,
    posterUrl: pack.posterUrl,
    pageUrl: pack.pageUrl,
    blog: {
      slug: blog.slug,
      title: blog.title,
      url: pack.blogUrl,
    },
    facebook,
    youtube,
    mail,
  });
}

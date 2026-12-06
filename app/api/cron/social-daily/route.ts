import { NextResponse } from "next/server";
import { mailConfigured } from "@/lib/mail";
import { sendSocialDailyDigest } from "@/lib/socialDigestMail";
import { getDailySocialPack } from "@/lib/socialPosts";
import { runDailyVideoSocialPublish } from "@/lib/socialPublish";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Video upload + Instagram processing can take longer than a text digest. */
export const maxDuration = 60;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Daily video campaign auto-post (Vercel Cron).
 * 1. Picks today's rotating campaign video (face / QR / visitor)
 * 2. Publishes to Facebook Page, Instagram Reels, and X when tokens are set
 * 3. Emails a digest with captions + publish results
 *
 * Schedule: vercel.json → 0 4 * * * (09:30 IST)
 * Query: ?dryRun=1 to skip live publishes (still returns planned payload)
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const dryRun =
    url.searchParams.get("dryRun") === "1" ||
    url.searchParams.get("dry_run") === "1";

  const pack = getDailySocialPack();
  const publish = await runDailyVideoSocialPublish({ dryRun });

  let mail: { sent: boolean; provider: string } = {
    sent: false,
    provider: "none",
  };

  if (mailConfigured()) {
    mail = await sendSocialDailyDigest(pack, publish);
  }

  return NextResponse.json({
    ok: true,
    dateKey: pack.dateKey,
    theme: pack.theme,
    pageUrl: pack.pageUrl,
    video: pack.video,
    networks: ["x", "facebook", "instagram"],
    publish,
    mail,
  });
}

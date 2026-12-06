import { NextResponse } from "next/server";
import { getAnprCampaignPack } from "@/lib/anprCampaignDaily";
import { sendAnprCampaignDigest } from "@/lib/anprCampaignMail";
import {
  facebookPageConfigured,
  postPhotoToFacebookPage,
  postToFacebookPage,
} from "@/lib/facebookPagePost";
import { mailConfigured } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Daily SMART PATROL ANPR / boom barrier campaign.
 * - Rotating copy + rotating visual (6-image set)
 * - Posts a Facebook Page PHOTO each day (different visual)
 * - Emails management the campaign pack + post status
 *
 * Schedule: vercel.json → 45 10 * * * (16:15 IST / 4:15 PM IST)
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pack = getAnprCampaignPack();

  let facebook = facebookPageConfigured()
    ? await postPhotoToFacebookPage({
        caption: pack.facebookMessage,
        imageUrl: pack.visualUrl,
      })
    : {
        configured: false,
        posted: false,
        skipped: true as const,
        kind: "photo" as const,
        error: "META_PAGE_ID / META_PAGE_ACCESS_TOKEN not set",
      };

  // Fallback: link post if photo publish fails (e.g. Meta cannot fetch image yet).
  if (facebook.configured && !facebook.posted && !facebook.skipped) {
    const fallback = await postToFacebookPage({
      message: `${pack.facebookMessage}\n\nVisual: ${pack.visualUrl}`,
      link: pack.pageUrl,
    });
    facebook = {
      ...fallback,
      error: fallback.posted
        ? `Photo failed (${facebook.error}); posted link fallback`
        : `Photo failed (${facebook.error}); link also failed (${fallback.error})`,
    };
  }

  let mail: { sent: boolean; provider: string } = {
    sent: false,
    provider: "none",
  };
  if (mailConfigured()) {
    mail = await sendAnprCampaignDigest(pack, facebook);
  }

  return NextResponse.json({
    ok: facebook.posted || mail.sent || facebook.skipped === true,
    dateKey: pack.dateKey,
    theme: pack.theme,
    visualId: pack.visualId,
    visualUrl: pack.visualUrl,
    pageUrl: pack.pageUrl,
    facebook,
    mail,
  });
}

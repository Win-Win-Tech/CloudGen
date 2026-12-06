import { NextResponse } from "next/server";
import { getAnprCampaignPack } from "@/lib/anprCampaignDaily";
import { sendAnprCampaignDigest } from "@/lib/anprCampaignMail";
import {
  facebookPageConfigured,
  postToFacebookPage,
} from "@/lib/facebookPagePost";
import { mailConfigured } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Daily SMART PATROL ANPR / boom barrier campaign.
 * - Rotating Facebook copy about CCTV ANPR + boom auto open/close
 * - Auto-post to the Facebook Page when META_PAGE_* is set
 * - Email the management team the campaign pack + post status
 *
 * Schedule: vercel.json → 45 10 * * * (16:15 IST / 4:15 PM IST)
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pack = getAnprCampaignPack();

  const facebook = facebookPageConfigured()
    ? await postToFacebookPage({
        message: pack.facebookMessage,
        link: pack.pageUrl,
      })
    : {
        configured: false,
        posted: false,
        skipped: true,
        error: "META_PAGE_ID / META_PAGE_ACCESS_TOKEN not set",
      };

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
    pageUrl: pack.pageUrl,
    facebook,
    mail,
  });
}

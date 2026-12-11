import { NextResponse } from "next/server";
import { runOutreachDailyAgent } from "@/lib/outreachAgent";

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
 * Daily agentic B2B outreach for SmartPatrol.
 * - Rotates MD/CEO/COO/CSO/Captain × security / FM / PMC / corporate segments
 * - Emails sales a find-list + full product/pricing pack
 * - Optionally sends to approved prospects when OUTREACH_SEND_ENABLED=true
 *
 * Invoked from seo-daily at 08:45 IST (Hobby cron limit) and available standalone.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runOutreachDailyAgent();
  return NextResponse.json({
    ok: result.digest.sent || result.sent > 0 || result.sendEnabled === false,
    ...result,
  });
}

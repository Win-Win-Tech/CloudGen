import { NextResponse } from "next/server";
import { runOutreachDailyAgent } from "@/lib/outreachAgent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Daily agentic B2B outreach for SmartPatrol.
 * - Rotates MD/CEO/COO/CSO/Captain × security / FM / PMC / corporate segments
 * - Auto-finds public B2B catalog contacts for today's segment (OUTREACH_AUTO_FIND)
 * - Emails sales a find-list and the complete solution summary
 * - Sends to approved prospects when OUTREACH_SEND_ENABLED=true (daily cap)
 *
 * Invoked from seo-daily at 8:00 AM IST (Hobby cron limit) and available standalone.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runOutreachDailyAgent();
    return NextResponse.json({
      ok: result.digest.sent || result.sent > 0 || result.sendEnabled === false,
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "outreach agent failed";
    const stack = err instanceof Error ? err.stack?.split("\n").slice(0, 8).join("\n") : "";
    return NextResponse.json({ ok: false, error: message, stack }, { status: 500 });
  }
}

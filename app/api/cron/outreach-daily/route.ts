import { NextResponse } from "next/server";
import { runOutreachDailyAgent } from "@/lib/outreachAgent";
import { loadOutreachSentLedger, outreachTodayDebug } from "@/lib/outreachSentLedger";
import { processDueWhatsAppDemoReminders } from "@/lib/whatsappDemoReminders";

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
 * Invoked from seo-daily at 8:00 AM IST, then continued later the same day
 * until OUTREACH_DAILY_LIMIT (default 20) new addresses have been accepted.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const inspect = new URL(req.url).searchParams.get("inspect") === "1";
    if (inspect) {
      const history = await loadOutreachSentLedger();
      return NextResponse.json({
        ok: true,
        mailboxRead: history.mailboxRead,
        todayCountKnown: history.todayCountKnown,
        alreadyToday: history.today.size,
        sentKnown: history.sent.size,
        error: history.error || null,
        todayDebug: outreachTodayDebug(),
      });
    }
    const result = await runOutreachDailyAgent();
    const whatsappReminders = await processDueWhatsAppDemoReminders(40).catch((err: unknown) => ({
      processed: 0,
      sent: 0,
      held: 0,
      failed: 0,
      error: err instanceof Error ? err.message : "WhatsApp demo reminders failed",
    }));
    return NextResponse.json({
      whatsappReminders,
      ok:
        result.digest.sent ||
        result.sent > 0 ||
        result.sendEnabled === false ||
        result.remainingToday === 0 ||
        result.rateLimited,
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "outreach agent failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

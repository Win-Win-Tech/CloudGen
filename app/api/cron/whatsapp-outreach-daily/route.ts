import { NextResponse } from "next/server";
import { runDailyWhatsAppOutreach } from "@/lib/whatsappOutreach";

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
 * Daily WhatsApp audience workflow.
 * Finds today's target companies, extracts public WhatsApp or phone numbers,
 * and sends the SmartPatrol introduction when WhatsApp sending is enabled.
 * Also runs from the 8:00 AM IST daily job.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await runDailyWhatsAppOutreach();
    return NextResponse.json({ ok: result.failed === 0, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "WhatsApp outreach failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

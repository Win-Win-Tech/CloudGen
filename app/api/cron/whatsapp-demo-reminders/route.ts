import { NextResponse } from "next/server";
import {
  listWhatsAppDemoReminders,
  processDueWhatsAppDemoReminders,
} from "@/lib/whatsappDemoReminders";
import {
  whatsappBusinessConfigured,
  whatsappDemoTemplate,
  whatsappSendBlockers,
  whatsappSendEnabled,
} from "@/lib/whatsappBusiness";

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
 * Send due WhatsApp demo booking reminders.
 * Also runs from the daily SEO job and the outreach schedule.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const run = await processDueWhatsAppDemoReminders(40);
  const recent = await listWhatsAppDemoReminders(30);
  return NextResponse.json({
    ok: run.failed === 0,
    configured: whatsappBusinessConfigured(),
    sendEnabled: whatsappSendEnabled(),
    demoTemplateSet: Boolean(whatsappDemoTemplate()),
    blockers: whatsappSendBlockers(),
    run,
    recent,
  });
}

import { NextResponse } from "next/server";
import {
  crmEmailStats,
  listCrmEmails,
  listScheduledFollowups,
} from "@/lib/emailCrm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret =
    process.env.CRM_API_SECRET?.trim() ||
    process.env.CRM_VIEW_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  if (header === `Bearer ${secret}`) return true;
  const key = new URL(req.url).searchParams.get("key")?.trim();
  return Boolean(key && key === secret);
}

/** CRM email ledger: outreach + follow-ups + lead nurture (with dates). */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const limit = Number(url.searchParams.get("limit") || "100");
  const sinceDays = Number(url.searchParams.get("days") || "30");

  const [emails, scheduled, stats] = await Promise.all([
    listCrmEmails({ limit, sinceDays }),
    listScheduledFollowups(50),
    crmEmailStats(sinceDays),
  ]);

  return NextResponse.json({
    ok: true,
    stats,
    emails,
    scheduledFollowups: scheduled,
  });
}

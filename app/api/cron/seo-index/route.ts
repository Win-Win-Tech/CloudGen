import { NextResponse } from "next/server";
import { runSeoIndexFix } from "@/lib/seoIndexFix";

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
 * Scan live URLs for Google index blockers and auto-repair what the site controls.
 * Also runs inside /api/cron/seo-daily. Call this after deploy to verify setup.
 * GET /api/cron/seo-index  Authorization: Bearer <CRON_SECRET>
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const report = await runSeoIndexFix();
  return NextResponse.json({
    ok: report.issues.filter((issue) => !issue.autoFixed).length === 0,
    ...report,
    issues: report.issues.slice(0, 40),
  });
}

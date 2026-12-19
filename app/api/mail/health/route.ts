import { NextResponse } from "next/server";
import { mailConfigStatus } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Diagnose outbound mail config (no passwords).
 * GET /api/mail/health  Authorization: Bearer <CRON_SECRET>
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: true, mail: await mailConfigStatus() });
}

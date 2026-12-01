import { NextResponse } from "next/server";
import {
  ensureGlobalVisitorAccess,
  tawkAdminConfigured,
} from "@/lib/tawkAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Turn OFF Tawk Country Restriction so visitors from every country load the
 * widget, appear in Monitoring, and fire agent notifications.
 *
 * Requires TAWK_API_KEY (tawk → profile → Rest API Keys).
 * Manual: GET /api/cron/tawk-global with Authorization: Bearer <CRON_SECRET>
 * Also runs from seo-daily when the key is configured.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!tawkAdminConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        skipped: true,
        reason:
          "Set TAWK_API_KEY (and optional TAWK_PROPERTY_ID / TAWK_WIDGET_ID) in Vercel env / secrets",
        dashboardFallback:
          "Or turn Country Restriction OFF in Tawk → Administration → Chat Widget → Availability Restriction",
      },
      { status: 200 },
    );
  }

  const result = await ensureGlobalVisitorAccess();
  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { upsertOutreachProspect } from "@/lib/outreachAgent";
import { sql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

const ProspectSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2).max(120),
  title: z.string().max(80).optional(),
  organization: z.string().min(2).max(160),
  companyType: z.enum([
    "security-consultant",
    "security-management",
    "property-management",
    "facility-management",
    "corporate-security",
  ]),
  industry: z.enum([
    "it-software",
    "manufacturing",
    "industrial-park",
    "residential",
    "commercial-real-estate",
    "healthcare",
    "campus-education",
    "logistics",
    "hospitality",
    "multi-site-agency",
  ]),
  region: z.string().max(40).optional(),
  country: z.string().max(80).optional(),
  phone: z.string().max(40).optional(),
  website: z.string().url().optional(),
  status: z.enum(["pending", "approved", "paused"]).optional(),
  notes: z.string().max(500).optional(),
});

/** List recent prospects (Bearer CRON_SECRET). */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rows = await sql(
    `SELECT id, email, full_name, title, organization, company_type, industry,
            region, country, status, last_contacted_at, unsubscribed_at, created_at
     FROM outreach_prospects
     ORDER BY created_at DESC
     LIMIT 100`,
  );
  return NextResponse.json({ ok: true, prospects: rows });
}

/** Import / upsert an approved prospect for the daily outreach agent. */
export async function POST(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ProspectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid prospect", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const id = await upsertOutreachProspect({
      ...parsed.data,
      status: parsed.data.status || "approved",
      source: "api",
    });
    return NextResponse.json({ ok: true, id, email: parsed.data.email });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Could not save prospect",
      },
      { status: 400 },
    );
  }
}

import { NextResponse } from "next/server";
import { runSeoPipeline, type SeoPipelineMode } from "@/lib/seoPipeline";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  if (header === `Bearer ${secret}`) return true;
  const key = new URL(req.url).searchParams.get("key")?.trim();
  return Boolean(key && key === secret);
}

function asMode(value: unknown): SeoPipelineMode | null {
  return value === "index" || value === "monitor" || value === "full" ? value : null;
}

async function run(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  let mode = asMode(url.searchParams.get("mode")) || "full";
  if (req.method === "POST") {
    const body = (await req.json().catch(() => ({}))) as { mode?: unknown };
    mode = asMode(body.mode) || mode;
  }
  const report = await runSeoPipeline(mode);
  return NextResponse.json({
    ...report,
    issues: report.issues.slice(0, 40),
    objectives: {
      ...report.objectives,
      content: {
        ...report.objectives.content,
        strikingDistance: report.objectives.content.strikingDistance.slice(0, 10),
      },
      competitors: {
        ...report.objectives.competitors,
        pages: report.objectives.competitors.pages.map((page) => ({
          name: page.name,
          url: page.url,
          ok: page.ok,
          title: page.title,
          gaps: page.gaps,
          overlap: page.overlap,
          error: page.error,
        })),
      },
      ranks: {
        ...report.objectives.ranks,
        rows: report.objectives.ranks.rows.slice(0, 20),
      },
      aiVisibility: {
        ...report.objectives.aiVisibility,
        rows: report.objectives.aiVisibility.rows.slice(0, 8),
      },
    },
  });
}

/**
 * Complete SEO pipeline for n8n or manual runs.
 * GET/POST /api/cron/seo-pipeline?mode=full|index|monitor
 * Authorization: Bearer <CRON_SECRET>
 * Browser: /api/cron/seo-pipeline?mode=monitor&key=<CRON_SECRET>
 */
export async function GET(req: Request) {
  return run(req);
}

export async function POST(req: Request) {
  return run(req);
}

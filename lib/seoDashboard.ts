import { sql } from "@/lib/db";
import type { SeoPipelineReport } from "@/lib/seoPipeline";

export type SeoDashboardRun = {
  id: string;
  mode: string;
  checkedAt: string;
  ok: boolean;
  issueCount: number;
  fixedCount: number;
  objectives: SeoPipelineReport["objectives"] | null;
  notes: string[];
};

type RunRow = {
  id: string;
  mode: string;
  checked_at: string | Date;
  ok: boolean;
  issue_count: number;
  fixed_count: number;
  summary: {
    objectives?: SeoPipelineReport["objectives"];
    notes?: string[];
  } | null;
};

function iso(value: string | Date) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export async function latestSeoRuns(limit = 8): Promise<SeoDashboardRun[]> {
  const rows = await sql<RunRow>(
    `SELECT id, mode, checked_at, ok, issue_count, fixed_count, summary
     FROM seo_pipeline_runs
     ORDER BY checked_at DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map((row) => ({
    id: row.id,
    mode: row.mode,
    checkedAt: iso(row.checked_at),
    ok: row.ok,
    issueCount: row.issue_count,
    fixedCount: row.fixed_count,
    objectives: row.summary?.objectives || null,
    notes: row.summary?.notes || [],
  }));
}

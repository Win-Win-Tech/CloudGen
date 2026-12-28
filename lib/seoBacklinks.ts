/**
 * Backlink analysis from observed referral traffic, plus DataForSEO when configured.
 * GA4 referral sources are sites that sent visits. They are not a full web link index.
 */

import { fetchGaReferralDomains, gaReportConfigured } from "@/lib/gaReport";
import { sql } from "@/lib/db";

export type BacklinkRow = {
  domain: string;
  source: "ga4-referral" | "dataforseo";
  sessions: number;
};

export type BacklinkReport = {
  configured: boolean;
  rows: BacklinkRow[];
  newDomains: string[];
  lostDomains: string[];
  dataForSeo?: {
    referringDomains?: number;
    backlinks?: number;
    error?: string;
  };
  notes: string[];
};

async function previousDomains(day: string) {
  try {
    const rows = await sql<{ referring_domain: string }>(
      `SELECT DISTINCT referring_domain
       FROM seo_backlink_snapshots
       WHERE checked_on = (
         SELECT MAX(checked_on) FROM seo_backlink_snapshots WHERE checked_on < $1
       )`,
      [day],
    );
    return new Set(rows.map((row) => row.referring_domain));
  } catch {
    return new Set<string>();
  }
}

async function persist(day: string, rows: BacklinkRow[]) {
  for (const row of rows) {
    try {
      await sql(
        `INSERT INTO seo_backlink_snapshots (id, checked_on, referring_domain, source, sessions)
         VALUES ($1,$2,$3,$4,$5)`,
        [crypto.randomUUID(), day, row.domain, row.source, row.sessions],
      );
    } catch {
      // Analysis still returns when the database is unavailable.
    }
  }
}

async function dataForSeoSummary() {
  const login = process.env.DATAFORSEO_LOGIN?.trim();
  const password = process.env.DATAFORSEO_PASSWORD?.trim();
  if (!login || !password) return undefined;
  try {
    const auth = Buffer.from(`${login}:${password}`).toString("base64");
    const res = await fetch("https://api.dataforseo.com/v3/backlinks/summary/live", {
      method: "POST",
      headers: {
        authorization: `Basic ${auth}`,
        "content-type": "application/json",
      },
      body: JSON.stringify([{ target: "cloudgentechnologies.com", include_subdomains: true }]),
      signal: AbortSignal.timeout(30_000),
    });
    const json = (await res.json()) as {
      tasks?: Array<{
        result?: Array<{ referring_domains?: number; backlinks?: number }>;
        status_message?: string;
      }>;
    };
    if (!res.ok) return { error: `DataForSEO HTTP ${res.status}` };
    const result = json.tasks?.[0]?.result?.[0];
    if (!result) return { error: json.tasks?.[0]?.status_message || "DataForSEO returned no summary" };
    return {
      referringDomains: result.referring_domains,
      backlinks: result.backlinks,
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "DataForSEO request failed" };
  }
}

export async function runBacklinkAnalysis(): Promise<BacklinkReport> {
  const day = new Date().toISOString().slice(0, 10);
  const notes: string[] = [];
  const rows: BacklinkRow[] = [];

  if (gaReportConfigured()) {
    const ga = await fetchGaReferralDomains();
    if (ga.error) notes.push(ga.error);
    for (const source of ga.rows) {
      rows.push({ domain: source.domain, source: "ga4-referral", sessions: source.sessions });
    }
    if (!ga.error) {
      notes.push(
        rows.length
          ? `GA4 recorded visits from ${rows.length} referral domain(s) in the last 7 days.`
          : "GA4 recorded no referral visits in the last 7 days.",
      );
    }
  } else {
    notes.push("GA4 is not configured, so referral domains were not read.");
  }

  const dataForSeo = await dataForSeoSummary();
  if (dataForSeo?.referringDomains !== undefined) {
    notes.push(
      `DataForSEO reports ${dataForSeo.referringDomains} referring domain(s) and ${dataForSeo.backlinks ?? 0} backlink(s).`,
    );
  } else if (dataForSeo?.error) {
    notes.push(dataForSeo.error);
  }

  const previous = await previousDomains(day);
  const current = new Set(rows.map((row) => row.domain));
  const newDomains = [...current].filter((domain) => previous.size > 0 && !previous.has(domain));
  const lostDomains = [...previous].filter((domain) => !current.has(domain));
  await persist(day, rows);

  return {
    configured: gaReportConfigured() || Boolean(dataForSeo && !dataForSeo.error),
    rows: rows.slice(0, 20),
    newDomains,
    lostDomains,
    dataForSeo,
    notes,
  };
}

/**
 * Rank tracking from Search Console positions for CloudGen focus keywords.
 * A keyword with no Search Console row is stored as not yet visible.
 */

import type { GscDailyReport, GscQueryPageRow, GscQueryRow } from "@/lib/gscReport";
import { SEO_DIGEST_FOCUS_SEEDS } from "@/lib/seoKeywords";
import { sql } from "@/lib/db";

export type RankRow = {
  keyword: string;
  region: "india" | "apac" | "emea" | "us" | "global";
  position: number | null;
  previousPosition: number | null;
  change: number | null;
  clicks: number;
  impressions: number;
  page: string | null;
  visible: boolean;
};

export type RankTrackReport = {
  tracked: number;
  visible: number;
  improved: number;
  declined: number;
  byRegion: Record<string, { tracked: number; visible: number; avgPosition: number | null }>;
  rows: RankRow[];
  notes: string[];
};

function regionOf(keyword: string): RankRow["region"] {
  const value = keyword.toLowerCase();
  if (/(india|tamil|madurai|chennai|bengaluru|mumbai|hyderabad)/.test(value)) return "india";
  if (/(singapore|malaysia|australia|indonesia|philippines|japan|apac)/.test(value)) return "apac";
  if (/(uae|dubai|uk|germany|qatar|saudi|europe|netherlands|south africa|emea)/.test(value)) {
    return "emea";
  }
  if (/(usa|united states|canada|california|america)/.test(value)) return "us";
  return "global";
}

function tokens(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2);
}

const PLACE_TOKENS = new Set([
  "india",
  "tamilnadu",
  "tamil",
  "madurai",
  "singapore",
  "malaysia",
  "australia",
  "indonesia",
  "philippines",
  "japan",
  "uae",
  "dubai",
  "germany",
  "qatar",
  "europe",
  "netherlands",
  "africa",
  "usa",
  "canada",
  "california",
  "america",
]);

function matchScore(keyword: string, query: string) {
  const needle = keyword.toLowerCase();
  const hay = query.toLowerCase();
  if (hay === needle) return 1;
  const keyTokens = tokens(keyword);
  if (!keyTokens.length) return 0;
  const queryTokens = new Set(tokens(query));
  const keyPlaces = keyTokens.filter((token) => PLACE_TOKENS.has(token));
  if (keyPlaces.length && !keyPlaces.some((token) => queryTokens.has(token))) return 0;
  const hit = keyTokens.filter((token) => queryTokens.has(token)).length;
  return hit / keyTokens.length;
}

function matchQuery(keyword: string, queries: GscQueryRow[]) {
  let best: GscQueryRow | null = null;
  let bestScore = 0;
  for (const row of queries) {
    const score = matchScore(keyword, row.query);
    if (score > bestScore) {
      best = row;
      bestScore = score;
    }
  }
  return bestScore >= 0.7 ? best : null;
}

function landingPage(keyword: string, rows: GscQueryPageRow[]) {
  let best: GscQueryPageRow | null = null;
  let bestScore = 0;
  for (const row of rows) {
    const score = matchScore(keyword, row.query);
    if (score > bestScore || (score === bestScore && best && row.position < best.position)) {
      best = row;
      bestScore = score;
    }
  }
  return bestScore >= 0.7 ? best?.page || null : null;
}

async function previousPositions(day: string) {
  const map = new Map<string, number>();
  try {
    const rows = await sql<{ keyword: string; position: number | null }>(
      `SELECT keyword, position
       FROM seo_rank_snapshots
       WHERE checked_on = (
         SELECT MAX(checked_on) FROM seo_rank_snapshots WHERE checked_on < $1
       )`,
      [day],
    );
    for (const row of rows) {
      if (row.position !== null) map.set(row.keyword, Number(row.position));
    }
  } catch {
    // First run has no history.
  }
  return map;
}

export async function runRankTracking(gsc: GscDailyReport | null): Promise<RankTrackReport> {
  const day = new Date().toISOString().slice(0, 10);
  const queries = gsc?.topQueries || [];
  const queryPages = gsc?.focusQueryPages || [];
  const previous = await previousPositions(day);
  const rows: RankRow[] = SEO_DIGEST_FOCUS_SEEDS.map((keyword) => {
    const match = matchQuery(keyword, queries);
    const position = match ? match.position : null;
    const previousPosition = previous.get(keyword) ?? null;
    return {
      keyword,
      region: regionOf(keyword),
      position,
      previousPosition,
      change:
        position !== null && previousPosition !== null
          ? Number((previousPosition - position).toFixed(1))
          : null,
      clicks: match?.clicks || 0,
      impressions: match?.impressions || 0,
      page: landingPage(keyword, queryPages),
      visible: Boolean(match),
    };
  });

  const hasLiveData = Boolean(gsc?.configured && !gsc.error);
  for (const row of hasLiveData ? rows : []) {
    try {
      await sql(
        `INSERT INTO seo_rank_snapshots
          (id, checked_on, keyword, region, position, clicks, impressions, page, visible)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          crypto.randomUUID(),
          day,
          row.keyword,
          row.region,
          row.position,
          row.clicks,
          row.impressions,
          row.page,
          row.visible,
        ],
      );
    } catch {
      // Tracking still returns when the database is unavailable.
    }
  }

  const byRegion: RankTrackReport["byRegion"] = {};
  for (const region of ["india", "apac", "emea", "us", "global"]) {
    const group = rows.filter((row) => row.region === region);
    const visible = group.filter((row) => row.position !== null);
    byRegion[region] = {
      tracked: group.length,
      visible: visible.length,
      avgPosition: visible.length
        ? Number((visible.reduce((sum, row) => sum + (row.position || 0), 0) / visible.length).toFixed(1))
        : null,
    };
  }

  return {
    tracked: rows.length,
    visible: rows.filter((row) => row.visible).length,
    improved: rows.filter((row) => (row.change || 0) > 0.5).length,
    declined: rows.filter((row) => (row.change || 0) < -0.5).length,
    byRegion,
    rows,
    notes: hasLiveData
      ? [
          `Rank tracking: ${rows.filter((row) => row.visible).length}/${rows.length} focus keyword(s) visible in Search Console (data is typically 2–3 days delayed).`,
          "A positive change means the keyword moved closer to position 1.",
        ]
      : [
          gsc?.error
            ? "Rank tracking has no live positions until Search Console access is fixed."
            : "Search Console is not configured, so rank tracking has no live positions.",
        ],
  };
}

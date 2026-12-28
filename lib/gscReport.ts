import { GoogleAuth } from "google-auth-library";
import { googleServiceAccount } from "@/lib/googleServiceAccount";
import { SEO_DIGEST_FOCUS_SEEDS } from "@/lib/seoKeywords";
import { site } from "@/lib/site";

export type GscQueryRow = {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

/** Keyword + landing page + position from Search Console (query × page). */
export type GscQueryPageRow = {
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

export type GscDailyReport = {
  configured: boolean;
  siteUrl: string | null;
  /** Inclusive start (YYYY-MM-DD) of the Search Console window. */
  startDate: string | null;
  /** Inclusive end (YYYY-MM-DD). GSC data is typically ~2–3 days delayed. */
  endDate: string | null;
  error?: string;
  totals: {
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  } | null;
  /**
   * Every Google search keyword Search Console returned for the period
   * (named queries only — Google may anonymize some low-volume queries).
   * Sorted by clicks desc, then impressions desc.
   */
  topQueries: GscQueryRow[];
  /** Landing pages from Google Search for the same period. */
  topPages: GscQueryRow[];
  /**
   * Focus / related product keywords with landing page + average position.
   * Filtered to SEO_DIGEST_FOCUS_SEEDS and closely related customer queries.
   */
  focusQueryPages: GscQueryPageRow[];
  /** True when more rows existed than we fetched (should be rare). */
  queriesTruncated?: boolean;
  pagesTruncated?: boolean;
  queryPagesTruncated?: boolean;
};

const GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";

/** GSC API max rows per request. */
const GSC_PAGE_SIZE = 25_000;
/** Soft cap so a huge property cannot blow up the digest email / cron. */
const MAX_QUERY_ROWS = 5_000;
const MAX_PAGE_ROWS = 1_000;
const MAX_QUERY_PAGE_ROWS = 5_000;
/** Cap how many focus keyword×page rows we render in the email. */
const MAX_FOCUS_EMAIL_ROWS = 200;
/** Lookback window (inclusive days) ending at the last "final" GSC day. */
const LOOKBACK_DAYS = 28;

const RELATED_STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "app",
  "auto",
  "code",
  "for",
  "in",
  "of",
  "on",
  "or",
  "system",
  "the",
  "to",
  "with",
]);

const RELATED_STRONG_TOKENS = new Set([
  "anpr",
  "attendance",
  "barrier",
  "biometric",
  "boom",
  "cctv",
  "checkpoint",
  "face",
  "gate",
  "mobile",
  "patrolling",
  "patrol",
  "qr",
  "tamilnadu",
  "tamil",
  "nadu",
  "vehicle",
  "visitor",
  "pass",
]);

export function gscCredentialsFromEnv(): object | null {
  return googleServiceAccount();
}

function siteHost() {
  return new URL(site.url).hostname.toLowerCase();
}

function domainProperty() {
  return `sc-domain:${siteHost().replace(/^www\./, "")}`;
}

/** Search Console property URL (must match GSC exactly). */
export function gscSiteUrl() {
  return process.env.GSC_SITE_URL?.trim() || domainProperty();
}

/** True when a Search Console property contains the live site host. */
export function gscPropertyCoversSite(property: string) {
  const host = siteHost();
  if (property.startsWith("sc-domain:")) {
    const domain = property.slice("sc-domain:".length).toLowerCase();
    return host === domain || host.endsWith(`.${domain}`);
  }
  try {
    const url = new URL(property);
    return url.protocol === "https:" && url.hostname.toLowerCase() === host && url.pathname === "/";
  } catch {
    return false;
  }
}

export type GscProperty = {
  siteUrl: string;
  canWrite: boolean;
  error?: string;
};

/** Pick a Search Console property the service account can use for the live host. */
export async function resolveGscProperty(accessToken: string): Promise<GscProperty> {
  const preferred = gscSiteUrl();
  const res = await fetch("https://www.googleapis.com/webmasters/v3/sites", {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(20_000),
  });
  const body = (await res.json().catch(() => ({}))) as {
    siteEntry?: Array<{ siteUrl?: string; permissionLevel?: string }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    return {
      siteUrl: preferred,
      canWrite: false,
      error: `Search Console property lookup failed (${res.status}) ${body.error?.message || ""}`.trim(),
    };
  }
  const usable = (body.siteEntry || []).filter(
    (entry) => entry.siteUrl && entry.permissionLevel !== "siteUnverifiedUser",
  );
  const candidates = [preferred, domainProperty(), `${site.url.replace(/\/$/, "")}/`];
  for (const candidate of candidates) {
    const match = usable.find((entry) => entry.siteUrl === candidate);
    if (match && gscPropertyCoversSite(candidate)) {
      return {
        siteUrl: candidate,
        canWrite: match.permissionLevel === "siteOwner" || match.permissionLevel === "siteFullUser",
      };
    }
  }
  const email = googleServiceAccount()?.client_email || "the service account";
  return {
    siteUrl: domainProperty(),
    canWrite: false,
    error: `Add ${email} as a Full user on Search Console property ${domainProperty()} so the live ${siteHost()} pages can be inspected.`,
  };
}

export function gscReportConfigured() {
  return Boolean(gscCredentialsFromEnv());
}

function ymd(d: Date) {
  return d.toISOString().slice(0, 10);
}

/**
 * GSC search analytics usually lag 2–3 days. Use a 28-day window ending
 * 3 days ago so the daily email lists the full set of customer search
 * keywords (not just a short 7-day sample).
 */
function defaultDateRange() {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 3);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (LOOKBACK_DAYS - 1));
  return { startDate: ymd(start), endDate: ymd(end) };
}

function num(v: unknown) {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

type GscApiRow = {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
};

function mapRows(
  rows: GscApiRow[] | undefined,
  keyLabel: "query" | "page",
): GscQueryRow[] {
  return (rows || []).map((row) => ({
    query: row.keys?.[0] || `(unknown ${keyLabel})`,
    clicks: num(row.clicks),
    impressions: num(row.impressions),
    ctr: num(row.ctr),
    position: num(row.position),
  }));
}

/** Prefer clicked keywords, then high-impression discovery terms. */
export function sortGscRows(rows: GscQueryRow[]): GscQueryRow[] {
  return [...rows].sort((a, b) => {
    if (b.clicks !== a.clicks) return b.clicks - a.clicks;
    if (b.impressions !== a.impressions) return b.impressions - a.impressions;
    return a.query.localeCompare(b.query);
  });
}

function emptyReport(partial?: Partial<GscDailyReport>): GscDailyReport {
  return {
    configured: false,
    siteUrl: gscSiteUrl(),
    startDate: null,
    endDate: null,
    totals: null,
    topQueries: [],
    topPages: [],
    focusQueryPages: [],
    ...partial,
  };
}

function tokenizeSearchText(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !RELATED_STOP_WORDS.has(t));
}

/** True when a live GSC query matches a focus seed or is closely related. */
export function isRelatedFocusQuery(
  query: string,
  seeds: string[] = SEO_DIGEST_FOCUS_SEEDS,
): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return false;
  const qTokens = new Set(tokenizeSearchText(q));

  for (const seed of seeds) {
    const s = seed.toLowerCase().trim();
    if (!s) continue;
    if (q === s || q.includes(s) || s.includes(q)) return true;

    const sTokens = tokenizeSearchText(s);
    if (!sTokens.length) continue;
    const overlap = sTokens.filter((t) => qTokens.has(t));
    if (overlap.length >= 2) return true;
    if (
      overlap.length >= 1 &&
      overlap.some((t) => RELATED_STRONG_TOKENS.has(t))
    ) {
      return true;
    }
  }
  return false;
}

export function sortGscQueryPageRows(rows: GscQueryPageRow[]): GscQueryPageRow[] {
  return [...rows].sort((a, b) => {
    if (b.clicks !== a.clicks) return b.clicks - a.clicks;
    if (b.impressions !== a.impressions) return b.impressions - a.impressions;
    if (a.position !== b.position) return a.position - b.position;
    return a.query.localeCompare(b.query);
  });
}

export function filterFocusQueryPages(
  rows: GscQueryPageRow[],
  seeds: string[] = SEO_DIGEST_FOCUS_SEEDS,
): GscQueryPageRow[] {
  return sortGscQueryPageRows(
    rows.filter((r) => isRelatedFocusQuery(r.query, seeds)),
  ).slice(0, MAX_FOCUS_EMAIL_ROWS);
}

/** Shorten landing URLs for email tables. */
export function shortGscPagePath(pageUrl: string, siteUrl?: string | null) {
  try {
    const u = new URL(pageUrl);
    const path = `${u.pathname}${u.search}` || "/";
    return path;
  } catch {
    if (siteUrl && pageUrl.startsWith(siteUrl)) {
      const rest = pageUrl.slice(siteUrl.length);
      return rest.startsWith("/") ? rest : `/${rest}`;
    }
    return pageUrl;
  }
}

async function searchAnalytics(
  accessToken: string,
  siteUrl: string,
  body: Record<string, unknown>,
) {
  const encoded = encodeURIComponent(siteUrl);
  const res = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encoded}/searchAnalytics/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    },
  );

  const json = (await res.json().catch(() => ({}))) as {
    error?: { message?: string; status?: string };
    rows?: GscApiRow[];
  };

  if (!res.ok) {
    const msg =
      json.error?.message ||
      `Search Console API HTTP ${res.status}`;
    throw new Error(msg);
  }

  return json;
}

/**
 * Page through Search Console until exhausted or softCap is reached.
 * Returns mapped + sorted rows and whether we stopped early.
 */
async function fetchAllDimensionRows(
  accessToken: string,
  siteUrl: string,
  startDate: string,
  endDate: string,
  dimension: "query" | "page",
  softCap: number,
): Promise<{ rows: GscQueryRow[]; truncated: boolean }> {
  const collected: GscApiRow[] = [];
  let startRow = 0;
  let truncated = false;

  while (collected.length < softCap) {
    const pageLimit = Math.min(GSC_PAGE_SIZE, softCap - collected.length);
    const res = await searchAnalytics(accessToken, siteUrl, {
      startDate,
      endDate,
      dimensions: [dimension],
      rowLimit: pageLimit,
      startRow,
      dataState: "final",
      type: "web",
    });
    const batch = res.rows || [];
    if (batch.length === 0) break;
    collected.push(...batch);
    if (batch.length < pageLimit) break;
    startRow += batch.length;
    if (collected.length >= softCap) {
      // One more probe to see if more data exists beyond the soft cap.
      const probe = await searchAnalytics(accessToken, siteUrl, {
        startDate,
        endDate,
        dimensions: [dimension],
        rowLimit: 1,
        startRow: collected.length,
        dataState: "final",
        type: "web",
      });
      truncated = (probe.rows?.length || 0) > 0;
      break;
    }
  }

  return {
    rows: sortGscRows(mapRows(collected, dimension)),
    truncated,
  };
}

/**
 * Page through Search Console query × page rows (keyword + landing + position).
 */
async function fetchAllQueryPageRows(
  accessToken: string,
  siteUrl: string,
  startDate: string,
  endDate: string,
  softCap: number,
): Promise<{ rows: GscQueryPageRow[]; truncated: boolean }> {
  const collected: GscApiRow[] = [];
  let startRow = 0;
  let truncated = false;

  while (collected.length < softCap) {
    const pageLimit = Math.min(GSC_PAGE_SIZE, softCap - collected.length);
    const res = await searchAnalytics(accessToken, siteUrl, {
      startDate,
      endDate,
      dimensions: ["query", "page"],
      rowLimit: pageLimit,
      startRow,
      dataState: "final",
      type: "web",
    });
    const batch = res.rows || [];
    if (batch.length === 0) break;
    collected.push(...batch);
    if (batch.length < pageLimit) break;
    startRow += batch.length;
    if (collected.length >= softCap) {
      const probe = await searchAnalytics(accessToken, siteUrl, {
        startDate,
        endDate,
        dimensions: ["query", "page"],
        rowLimit: 1,
        startRow: collected.length,
        dataState: "final",
        type: "web",
      });
      truncated = (probe.rows?.length || 0) > 0;
      break;
    }
  }

  const rows = sortGscQueryPageRows(
    collected.map((row) => ({
      query: row.keys?.[0] || "(unknown query)",
      page: row.keys?.[1] || "(unknown page)",
      clicks: num(row.clicks),
      impressions: num(row.impressions),
      ctr: num(row.ctr),
      position: num(row.position),
    })),
  );

  return { rows, truncated };
}

/**
 * Pull Google Search Console keyword + landing data for the daily digest.
 * Reuses GA_SERVICE_ACCOUNT_JSON. Add that service account email as a user
 * on the Search Console property, and enable the Search Console API in GCP.
 */
export async function fetchGscDailyReport(): Promise<GscDailyReport> {
  const credentials = gscCredentialsFromEnv();
  let siteUrl = gscSiteUrl();
  const { startDate, endDate } = defaultDateRange();

  if (!credentials) {
    return emptyReport({
      configured: false,
      error: "Missing or invalid GA_SERVICE_ACCOUNT_JSON",
      startDate,
      endDate,
    });
  }

  try {
    const auth = new GoogleAuth({
      credentials,
      scopes: [GSC_SCOPE],
    });
    const client = await auth.getClient();
    const tokenRes = await client.getAccessToken();
    const accessToken =
      typeof tokenRes === "string" ? tokenRes : tokenRes?.token;
    if (!accessToken) {
      return emptyReport({
        configured: true,
        siteUrl,
        startDate,
        endDate,
        error: "Could not obtain Search Console access token",
      });
    }

    const property = await resolveGscProperty(accessToken);
    siteUrl = property.siteUrl;
    if (property.error) {
      return emptyReport({ configured: true, siteUrl, startDate, endDate, error: property.error });
    }

    const [totalsRes, queries, pages, queryPages] = await Promise.all([
      searchAnalytics(accessToken, siteUrl, {
        startDate,
        endDate,
        dimensions: [],
        rowLimit: 1,
        dataState: "final",
        type: "web",
      }),
      fetchAllDimensionRows(
        accessToken,
        siteUrl,
        startDate,
        endDate,
        "query",
        MAX_QUERY_ROWS,
      ),
      fetchAllDimensionRows(
        accessToken,
        siteUrl,
        startDate,
        endDate,
        "page",
        MAX_PAGE_ROWS,
      ),
      fetchAllQueryPageRows(
        accessToken,
        siteUrl,
        startDate,
        endDate,
        MAX_QUERY_PAGE_ROWS,
      ),
    ]);

    const totalRow = totalsRes.rows?.[0];
    const totals = totalRow
      ? {
          clicks: num(totalRow.clicks),
          impressions: num(totalRow.impressions),
          ctr: num(totalRow.ctr),
          position: num(totalRow.position),
        }
      : {
          clicks: 0,
          impressions: 0,
          ctr: 0,
          position: 0,
        };

    return {
      configured: true,
      siteUrl,
      startDate,
      endDate,
      totals,
      topQueries: queries.rows,
      topPages: pages.rows,
      focusQueryPages: filterFocusQueryPages(queryPages.rows),
      queriesTruncated: queries.truncated,
      pagesTruncated: pages.truncated,
      queryPagesTruncated: queryPages.truncated,
    };
  } catch (err) {
    return emptyReport({
      configured: true,
      siteUrl,
      startDate,
      endDate,
      error: err instanceof Error ? err.message : "Search Console API failed",
    });
  }
}

export function formatCtr(ctr: number) {
  const pct = ctr <= 1 ? ctr * 100 : ctr;
  return `${pct.toFixed(1)}%`;
}

export function formatPosition(position: number) {
  return position > 0 ? position.toFixed(1) : "—";
}

/** Sum of named-query metrics (may be less than totals due to anonymized queries). */
export function sumGscRows(rows: GscQueryRow[]) {
  return rows.reduce(
    (acc, r) => {
      acc.clicks += r.clicks;
      acc.impressions += r.impressions;
      return acc;
    },
    { clicks: 0, impressions: 0 },
  );
}

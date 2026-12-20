import { BetaAnalyticsDataClient } from "@google-analytics/data";

export type GaRow = { label: string; value: number; extra?: string };

export type GaDailyReport = {
  configured: boolean;
  propertyId: string | null;
  error?: string;
  yesterday: {
    activeUsers: number;
    sessions: number;
    screenPageViews: number;
    engagedSessions: number;
    averageSessionDurationSec: number;
    bounceRate: number;
  } | null;
  last7Days: {
    activeUsers: number;
    sessions: number;
    screenPageViews: number;
    engagedSessions: number;
  } | null;
  topPages: GaRow[];
  topChannels: GaRow[];
  topCountries: GaRow[];
  topSources: GaRow[];
  organicLandingPages: GaRow[];
};

function propertyId() {
  const raw =
    process.env.GA4_PROPERTY_ID?.trim() ||
    process.env.GOOGLE_ANALYTICS_PROPERTY_ID?.trim() ||
    "";
  return raw.replace(/^properties\//, "") || null;
}

function credentialsFromEnv(): object | null {
  const raw = process.env.GA_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as object;
  } catch {
    // Allow base64-encoded JSON (easier to paste into Vercel)
    try {
      const decoded = Buffer.from(raw, "base64").toString("utf8");
      return JSON.parse(decoded) as object;
    } catch {
      return null;
    }
  }
}

export function gaReportConfigured() {
  return Boolean(propertyId() && credentialsFromEnv());
}

function metricNumber(
  row: { metricValues?: Array<{ value?: string | null }> | null } | undefined,
  index: number,
) {
  const v = row?.metricValues?.[index]?.value;
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function emptyReport(partial?: Partial<GaDailyReport>): GaDailyReport {
  return {
    configured: false,
    propertyId: propertyId(),
    yesterday: null,
    last7Days: null,
    topPages: [],
    topChannels: [],
    topCountries: [],
    topSources: [],
    organicLandingPages: [],
    ...partial,
  };
}

function clientOrNull() {
  const credentials = credentialsFromEnv();
  if (!credentials) return null;
  return new BetaAnalyticsDataClient({ credentials });
}

async function totals(
  client: BetaAnalyticsDataClient,
  property: string,
  startDate: string,
  endDate: string,
) {
  const [response] = await client.runReport({
    property,
    dateRanges: [{ startDate, endDate }],
    metrics: [
      { name: "activeUsers" },
      { name: "sessions" },
      { name: "screenPageViews" },
      { name: "engagedSessions" },
      { name: "averageSessionDuration" },
      { name: "bounceRate" },
    ],
  });
  const row = response.rows?.[0];
  return {
    activeUsers: metricNumber(row, 0),
    sessions: metricNumber(row, 1),
    screenPageViews: metricNumber(row, 2),
    engagedSessions: metricNumber(row, 3),
    averageSessionDurationSec: metricNumber(row, 4),
    bounceRate: metricNumber(row, 5),
  };
}

async function dimensionReport(
  client: BetaAnalyticsDataClient,
  property: string,
  dimension: string,
  metric: string,
  startDate: string,
  endDate: string,
  limit = 8,
  dimensionFilter?: object,
): Promise<GaRow[]> {
  const [response] = await client.runReport({
    property,
    dateRanges: [{ startDate, endDate }],
    dimensions: [{ name: dimension }],
    metrics: [{ name: metric }],
    orderBys: [{ metric: { metricName: metric }, desc: true }],
    limit,
    ...(dimensionFilter ? { dimensionFilter } : {}),
  });

  return (response.rows || []).map((row) => ({
    label: row.dimensionValues?.[0]?.value || "(not set)",
    value: metricNumber(row, 0),
  }));
}

async function sourceMediumReport(
  client: BetaAnalyticsDataClient,
  property: string,
  startDate: string,
  endDate: string,
  limit = 8,
): Promise<GaRow[]> {
  const [response] = await client.runReport({
    property,
    dateRanges: [{ startDate, endDate }],
    dimensions: [{ name: "sessionSource" }, { name: "sessionMedium" }],
    metrics: [{ name: "sessions" }],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit,
  });

  return (response.rows || []).map((row) => ({
    label: `${row.dimensionValues?.[0]?.value || "(direct)"} / ${row.dimensionValues?.[1]?.value || "(none)"}`,
    value: metricNumber(row, 0),
  }));
}

export type GaReferralDomain = { domain: string; sessions: number };

/**
 * Referral domains that sent visits in the last 7 days.
 * This is observed referral traffic, not a full web backlink index.
 */
export async function fetchGaReferralDomains(limit = 40): Promise<{
  configured: boolean;
  error?: string;
  rows: GaReferralDomain[];
}> {
  const id = propertyId();
  const client = clientOrNull();
  if (!id || !client) {
    return {
      configured: false,
      error: !id ? "Missing GA4_PROPERTY_ID" : "Missing or invalid GA_SERVICE_ACCOUNT_JSON",
      rows: [],
    };
  }
  try {
    const [response] = await client.runReport({
      property: `properties/${id}`,
      dateRanges: [{ startDate: "7daysAgo", endDate: "yesterday" }],
      dimensions: [{ name: "sessionSource" }],
      metrics: [{ name: "sessions" }],
      dimensionFilter: {
        filter: {
          fieldName: "sessionMedium",
          stringFilter: { value: "referral", matchType: "EXACT" },
        },
      },
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit,
    });
    const rows = (response.rows || [])
      .map((row) => ({
        domain: (row.dimensionValues?.[0]?.value || "").replace(/^www\./, "").toLowerCase(),
        sessions: metricNumber(row, 0),
      }))
      .filter((row) => row.domain && row.domain !== "(direct)" && row.domain !== "(not set)");
    return { configured: true, rows };
  } catch (err) {
    return {
      configured: true,
      error: err instanceof Error ? err.message : "GA4 referral report failed",
      rows: [],
    };
  }
}

/**
 * Pull a detailed GA4 snapshot for the daily digest.
 * Requires GA4_PROPERTY_ID + GA_SERVICE_ACCOUNT_JSON (Viewer on the property).
 */
export async function fetchGaDailyReport(): Promise<GaDailyReport> {
  const id = propertyId();
  const client = clientOrNull();
  if (!id || !client) {
    return emptyReport({
      configured: false,
      error: !id
        ? "Missing GA4_PROPERTY_ID"
        : "Missing or invalid GA_SERVICE_ACCOUNT_JSON",
    });
  }

  const property = `properties/${id}`;

  try {
    const [
      yesterday,
      last7,
      topPages,
      topChannels,
      topCountries,
      topSources,
      organicLandingPages,
    ] = await Promise.all([
      totals(client, property, "yesterday", "yesterday"),
      totals(client, property, "7daysAgo", "yesterday"),
      dimensionReport(
        client,
        property,
        "pagePath",
        "screenPageViews",
        "7daysAgo",
        "yesterday",
        8,
      ),
      dimensionReport(
        client,
        property,
        "sessionDefaultChannelGrouping",
        "sessions",
        "7daysAgo",
        "yesterday",
        8,
      ),
      dimensionReport(
        client,
        property,
        "country",
        "activeUsers",
        "7daysAgo",
        "yesterday",
        5,
      ),
      sourceMediumReport(client, property, "7daysAgo", "yesterday", 8),
      dimensionReport(
        client,
        property,
        "landingPagePlusQueryString",
        "sessions",
        "7daysAgo",
        "yesterday",
        8,
        {
          filter: {
            fieldName: "sessionDefaultChannelGrouping",
            stringFilter: { value: "Organic Search", matchType: "EXACT" },
          },
        },
      ),
    ]);

    return {
      configured: true,
      propertyId: id,
      yesterday: {
        activeUsers: yesterday.activeUsers,
        sessions: yesterday.sessions,
        screenPageViews: yesterday.screenPageViews,
        engagedSessions: yesterday.engagedSessions,
        averageSessionDurationSec: yesterday.averageSessionDurationSec,
        bounceRate: yesterday.bounceRate,
      },
      last7Days: {
        activeUsers: last7.activeUsers,
        sessions: last7.sessions,
        screenPageViews: last7.screenPageViews,
        engagedSessions: last7.engagedSessions,
      },
      topPages,
      topChannels,
      topCountries,
      topSources,
      organicLandingPages,
    };
  } catch (err) {
    return emptyReport({
      configured: true,
      propertyId: id,
      error: err instanceof Error ? err.message : "GA4 API request failed",
    });
  }
}

export type GaTotals = {
  activeUsers: number;
  sessions: number;
  screenPageViews: number;
  engagedSessions: number;
  averageSessionDurationSec: number;
  bounceRate: number;
};

export type GaDayPoint = {
  date: string;
  activeUsers: number;
  sessions: number;
  pageViews: number;
};

export type GaVisitorReport = {
  configured: boolean;
  propertyId: string | null;
  error?: string;
  today: GaTotals | null;
  yesterday: GaTotals | null;
  daily: GaDayPoint[];
  countries: GaRow[];
  cities: GaRow[];
  pages: GaRow[];
  channels: GaRow[];
  devices: GaRow[];
};

function emptyVisitorReport(
  partial?: Partial<GaVisitorReport>,
): GaVisitorReport {
  return {
    configured: false,
    propertyId: propertyId(),
    today: null,
    yesterday: null,
    daily: [],
    countries: [],
    cities: [],
    pages: [],
    channels: [],
    devices: [],
    ...partial,
  };
}

function formatGaDate(raw: string) {
  if (!/^\d{8}$/.test(raw)) return raw;
  return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
}

async function dailySeries(
  client: BetaAnalyticsDataClient,
  property: string,
): Promise<GaDayPoint[]> {
  const [response] = await client.runReport({
    property,
    dateRanges: [{ startDate: "6daysAgo", endDate: "today" }],
    dimensions: [{ name: "date" }],
    metrics: [
      { name: "activeUsers" },
      { name: "sessions" },
      { name: "screenPageViews" },
    ],
    orderBys: [{ dimension: { dimensionName: "date" } }],
  });

  return (response.rows || []).map((row) => ({
    date: formatGaDate(row.dimensionValues?.[0]?.value || ""),
    activeUsers: metricNumber(row, 0),
    sessions: metricNumber(row, 1),
    pageViews: metricNumber(row, 2),
  }));
}

async function cityReport(
  client: BetaAnalyticsDataClient,
  property: string,
  limit = 8,
): Promise<GaRow[]> {
  const [response] = await client.runReport({
    property,
    dateRanges: [{ startDate: "today", endDate: "today" }],
    dimensions: [{ name: "city" }, { name: "country" }],
    metrics: [{ name: "activeUsers" }],
    orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
    limit,
  });

  return (response.rows || []).map((row) => {
    const city = row.dimensionValues?.[0]?.value || "(not set)";
    const country = row.dimensionValues?.[1]?.value || "";
    return {
      label: country && country !== "(not set)" ? `${city}, ${country}` : city,
      value: metricNumber(row, 0),
    };
  });
}

/**
 * Visitor snapshot for the 2:30 PM IST sales email.
 * "today" is the Google Analytics property day, and includes visits still in progress.
 */
export async function fetchGaVisitorReport(): Promise<GaVisitorReport> {
  const id = propertyId();
  const client = clientOrNull();
  if (!id || !client) {
    return emptyVisitorReport({
      configured: false,
      error: !id
        ? "Missing GA4_PROPERTY_ID"
        : "Missing or invalid GA_SERVICE_ACCOUNT_JSON",
    });
  }

  const property = `properties/${id}`;

  try {
    const [today, yesterday, daily, countries, cities, pages, channels, devices] =
      await Promise.all([
        totals(client, property, "today", "today"),
        totals(client, property, "yesterday", "yesterday"),
        dailySeries(client, property),
        dimensionReport(client, property, "country", "activeUsers", "today", "today", 15),
        cityReport(client, property, 8),
        dimensionReport(client, property, "pagePath", "screenPageViews", "today", "today", 10),
        dimensionReport(
          client,
          property,
          "sessionDefaultChannelGrouping",
          "sessions",
          "today",
          "today",
          8,
        ),
        dimensionReport(client, property, "deviceCategory", "activeUsers", "today", "today", 5),
      ]);

    return {
      configured: true,
      propertyId: id,
      today,
      yesterday,
      daily,
      countries,
      cities,
      pages,
      channels,
      devices,
    };
  } catch (err) {
    return emptyVisitorReport({
      configured: true,
      propertyId: id,
      error: err instanceof Error ? err.message : "GA4 visitor report failed",
    });
  }
}

export function formatDuration(seconds: number) {
  if (!seconds || seconds < 0) return "0s";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function formatPct(rate: number) {
  // GA4 bounceRate is 0–1
  const pct = rate <= 1 ? rate * 100 : rate;
  return `${pct.toFixed(1)}%`;
}

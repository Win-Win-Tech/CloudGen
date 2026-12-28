import { GoogleAuth } from "google-auth-library";
import { fetchGaDailyReport, gaReportConfigured } from "@/lib/gaReport";
import { googleServiceAccount } from "@/lib/googleServiceAccount";
import {
  fetchGscDailyReport,
  gscReportConfigured,
  type GscDailyReport,
} from "@/lib/gscReport";
import { site } from "@/lib/site";
import type { SeoIssue } from "@/lib/seoTechnical";

export type PerformanceSnapshot = {
  gaConfigured: boolean;
  gscConfigured: boolean;
  gaError?: string;
  gscError?: string;
  yesterdayUsers?: number;
  last7Users?: number;
  gscClicks?: number;
  gscImpressions?: number;
  gscPosition?: number;
  pagespeed?: {
    url: string;
    performance?: number;
    lcpMs?: number;
    cls?: number;
    error?: string;
  };
  issues: SeoIssue[];
};

async function pagespeed(url: string) {
  const key = process.env.PAGESPEED_API_KEY?.trim();
  const endpoint = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  endpoint.searchParams.set("url", url);
  endpoint.searchParams.set("strategy", "mobile");
  endpoint.searchParams.set("category", "performance");
  const headers: Record<string, string> = {};
  const account = key ? null : googleServiceAccount();
  if (key) {
    endpoint.searchParams.set("key", key);
  } else if (account) {
    const client = await new GoogleAuth({ credentials: account, scopes: ["openid"] }).getClient();
    const tokenRes = await client.getAccessToken();
    const token = typeof tokenRes === "string" ? tokenRes : tokenRes?.token;
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(endpoint, { headers, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) {
    if (account && res.status === 403) {
      return {
        url,
        error: `Enable the PageSpeed Insights API in Google Cloud project ${account.project_id || "for the service account"}, or set PAGESPEED_API_KEY.`,
      };
    }
    if (!key && res.status === 429) {
      return { url, error: "PageSpeed quota exceeded — set PAGESPEED_API_KEY." };
    }
    return { url, error: `PageSpeed HTTP ${res.status}` };
  }
  const json = (await res.json()) as {
    lighthouseResult?: {
      categories?: { performance?: { score?: number } };
      audits?: {
        "largest-contentful-paint"?: { numericValue?: number };
        "cumulative-layout-shift"?: { numericValue?: number };
      };
    };
  };
  const score = json.lighthouseResult?.categories?.performance?.score;
  return {
    url,
    performance: typeof score === "number" ? Math.round(score * 100) : undefined,
    lcpMs: json.lighthouseResult?.audits?.["largest-contentful-paint"]?.numericValue,
    cls: json.lighthouseResult?.audits?.["cumulative-layout-shift"]?.numericValue,
  };
}

export async function runPerformanceMonitor(
  gscPrefetch?: GscDailyReport | null,
): Promise<PerformanceSnapshot> {
  const issues: SeoIssue[] = [];
  const [ga, gsc] = await Promise.all([
    gaReportConfigured() ? fetchGaDailyReport() : Promise.resolve(null),
    gscPrefetch !== undefined
      ? Promise.resolve(gscPrefetch)
      : gscReportConfigured()
        ? fetchGscDailyReport()
        : Promise.resolve(null),
  ]);

  if (ga?.error) {
    issues.push({
      url: site.url,
      code: "ga_error",
      detail: ga.error,
      autoFixed: false,
      objective: "performance",
    });
  }
  if (gsc?.error) {
    issues.push({
      url: site.url,
      code: "gsc_error",
      detail: gsc.error,
      autoFixed: false,
      objective: "performance",
    });
  }

  let speed: PerformanceSnapshot["pagespeed"];
  try {
    speed = await pagespeed(site.url);
    if (speed.performance !== undefined && speed.performance < 50) {
      issues.push({
        url: site.url,
        code: "cwv_performance",
        detail: `Mobile PageSpeed score ${speed.performance}`,
        autoFixed: false,
        objective: "performance",
      });
    }
  } catch (err) {
    speed = {
      url: site.url,
      error: err instanceof Error ? err.message : "PageSpeed failed",
    };
  }

  return {
    gaConfigured: Boolean(ga?.configured),
    gscConfigured: Boolean(gsc?.configured),
    gaError: ga?.error,
    gscError: gsc?.error,
    yesterdayUsers: ga?.yesterday?.activeUsers,
    last7Users: ga?.last7Days?.activeUsers,
    gscClicks: gsc?.totals?.clicks,
    gscImpressions: gsc?.totals?.impressions,
    gscPosition: gsc?.totals?.position,
    pagespeed: speed,
    issues,
  };
}

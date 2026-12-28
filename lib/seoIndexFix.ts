/**
 * Detect Google index blockers on the live site and repair what we control:
 * canonical / noindex / sitemap / robots signals, cache revalidation, and
 * Search Console sitemap resubmit. Google still decides whether a URL is indexed.
 */

import { revalidatePath } from "next/cache";
import { GoogleAuth } from "google-auth-library";
import { sql } from "@/lib/db";
import {
  gscCredentialsFromEnv,
  gscReportConfigured,
  gscSiteUrl,
  resolveGscProperty,
} from "@/lib/gscReport";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export type IndexIssueCode =
  | "http_error"
  | "redirected"
  | "noindex"
  | "robots_blocked"
  | "missing_canonical"
  | "canonical_mismatch"
  | "sitemap_missing"
  | "robots_missing_sitemap"
  | "gsc_not_indexed"
  | "gsc_canonical_google"
  | "host_mismatch";

export type IndexIssue = {
  url: string;
  code: IndexIssueCode;
  detail: string;
  autoFixed: boolean;
};

export type IndexFixReport = {
  checkedAt: string;
  scanned: number;
  sitemapUrlCount: number;
  issues: IndexIssue[];
  fixed: number;
  sitemapSubmitted: boolean;
  sitemapSubmitError?: string;
  inspected: number;
  gscConfigured: boolean;
  notes: string[];
};

const CORE_PATHS = [
  "/",
  "/about",
  "/solutions",
  "/pricing",
  "/contact",
  "/demo",
  "/app",
  "/blog",
  "/regions",
  "/industries",
  "/testimonials",
  "/privacy",
  "/campaigns/cctv-ai",
];

const GSC_WRITE = "https://www.googleapis.com/auth/webmasters";

function normalizeUrl(raw: string) {
  try {
    const url = new URL(raw, site.url);
    url.hash = "";
    url.search = "";
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    const path = url.pathname.replace(/\/+$/, "") || "";
    return `https://${host}${path}`;
  } catch {
    return raw.replace(/\/+$/, "");
  }
}

function pathFromUrl(raw: string) {
  try {
    const url = new URL(raw, site.url);
    return url.pathname || "/";
  } catch {
    return "/";
  }
}

function attr(html: string, pattern: RegExp) {
  const match = html.match(pattern);
  return match?.[1]?.trim() || "";
}

function pageSignals(html: string, headers: Headers) {
  const robots = [
    attr(html, /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i),
    attr(html, /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']robots["']/i),
    attr(html, /<meta[^>]+name=["']googlebot["'][^>]+content=["']([^"']+)["']/i),
    headers.get("x-robots-tag") || "",
  ]
    .join(",")
    .toLowerCase();
  const canonical =
    attr(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ||
    attr(html, /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i);
  return {
    noindex: /\bnoindex\b/.test(robots),
    canonical,
  };
}

async function fetchText(url: string) {
  const res = await fetch(url, {
    method: "GET",
    redirect: "manual",
    cache: "no-store",
    headers: { "User-Agent": "CloudGenIndexFix/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text().catch(() => "");
  return { res, text };
}

function parseSitemapLocs(xml: string) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]!);
}

export async function collectSitemapPageUrls(sitemapUrl: string) {
  const sitemap = await fetchText(sitemapUrl);
  if (sitemap.res.status !== 200) {
    return { status: sitemap.res.status, urls: [] as string[] };
  }
  const locs = parseSitemapLocs(sitemap.text);
  const nested = locs.filter((url) => /\/sitemap\/[^/]+\.xml$/i.test(url));
  if (!nested.length) return { status: 200, urls: locs };
  const pages: string[] = [];
  for (const child of nested) {
    const part = await fetchText(child);
    if (part.res.status === 200) pages.push(...parseSitemapLocs(part.text));
  }
  return { status: 200, urls: pages };
}

function robotsAllowsSitemap(robotsTxt: string, sitemapUrl: string) {
  return robotsTxt.toLowerCase().includes(sitemapUrl.toLowerCase()) ||
    /sitemap:\s*\S*sitemap\.xml/i.test(robotsTxt);
}

function dayIndex(d = new Date()) {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const now = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.floor((now - start) / 86_400_000);
}

async function gscToken() {
  const credentials = gscCredentialsFromEnv();
  if (!credentials) return null;
  const auth = new GoogleAuth({
    credentials,
    scopes: [GSC_WRITE],
  });
  const client = await auth.getClient();
  const tokenRes = await client.getAccessToken();
  return typeof tokenRes === "string" ? tokenRes : tokenRes?.token || null;
}

async function submitSitemap(sitemapUrl: string, token: string, siteUrl: string) {
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(sitemapUrl)}`;
  const res = await fetch(endpoint, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return {
      ok: false as const,
      error: `Sitemap submit failed (${res.status}) ${detail.slice(0, 180)}`,
    };
  }
  return { ok: true as const };
}

async function inspectUrl(inspectionUrl: string, token: string, siteUrl: string) {
  const res = await fetch(
    "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inspectionUrl,
        siteUrl,
      }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  const body = (await res.json().catch(() => null)) as
    | {
        inspectionResult?: {
          indexStatusResult?: {
            coverageState?: string;
            verdict?: string;
            googleCanonical?: string;
            userCanonical?: string;
            indexingState?: string;
            robotsTxtState?: string;
            pageFetchState?: string;
          };
        };
        error?: { message?: string };
      }
    | null;
  if (!res.ok) {
    return {
      error: body?.error?.message || `URL Inspection failed (${res.status})`,
    };
  }
  return { result: body?.inspectionResult?.indexStatusResult || {} };
}

async function persistRun(report: IndexFixReport) {
  const runId = crypto.randomUUID();
  try {
    await sql(
      `INSERT INTO seo_index_runs
        (id, scanned, issues, fixed, sitemap_submitted, summary)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
      [
        runId,
        report.scanned,
        report.issues.length,
        report.fixed,
        report.sitemapSubmitted,
        JSON.stringify({
          notes: report.notes,
          inspected: report.inspected,
          sitemapUrlCount: report.sitemapUrlCount,
        }),
      ],
    );
    for (const issue of report.issues.slice(0, 80)) {
      await sql(
        `INSERT INTO seo_index_issues (id, run_id, url, code, detail, auto_fixed)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [
          crypto.randomUUID(),
          runId,
          issue.url,
          issue.code,
          issue.detail,
          issue.autoFixed,
        ],
      );
    }
  } catch {
    // DB is optional for the scan itself.
  }
}

export async function runSeoIndexFix(): Promise<IndexFixReport> {
  const notes: string[] = [];
  const issues: IndexIssue[] = [];
  const sitemapUrl = absoluteUrl("/sitemap.xml");
  const robotsUrl = absoluteUrl("/robots.txt");
  const origin = site.url.replace(/\/$/, "");

  const gscHost = (() => {
    try {
      const raw = gscSiteUrl();
      if (raw.startsWith("sc-domain:")) return raw.slice("sc-domain:".length);
      return new URL(raw).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  })();
  const siteHost = new URL(origin).hostname.replace(/^www\./, "");
  if (gscHost && gscHost !== siteHost) {
    issues.push({
      url: origin,
      code: "host_mismatch",
      detail: `GSC_SITE_URL host (${gscHost}) does not match site host (${siteHost})`,
      autoFixed: false,
    });
  }

  let sitemapLocs: string[] = [];
  try {
    const robots = await fetchText(robotsUrl);
    if (robots.res.status !== 200) {
      issues.push({
        url: robotsUrl,
        code: "http_error",
        detail: `robots.txt returned ${robots.res.status}`,
        autoFixed: false,
      });
    } else if (!robotsAllowsSitemap(robots.text, sitemapUrl)) {
      issues.push({
        url: robotsUrl,
        code: "robots_missing_sitemap",
        detail: "robots.txt does not advertise the sitemap",
        autoFixed: false,
      });
    }

    const sitemap = await collectSitemapPageUrls(sitemapUrl);
    if (sitemap.status !== 200) {
      issues.push({
        url: sitemapUrl,
        code: "sitemap_missing",
        detail: `sitemap.xml returned ${sitemap.status}`,
        autoFixed: false,
      });
    } else {
      sitemapLocs = sitemap.urls;
      if (!sitemapLocs.length) {
        issues.push({
          url: sitemapUrl,
          code: "sitemap_missing",
          detail: "sitemap.xml contained no URLs",
          autoFixed: false,
        });
      }
    }
  } catch (err) {
    issues.push({
      url: sitemapUrl,
      code: "sitemap_missing",
      detail: err instanceof Error ? err.message : "sitemap fetch failed",
      autoFixed: false,
    });
  }

  const rotate = sitemapLocs.filter((_, i) => i % 12 === dayIndex() % 12);
  const scanUrls = [
    ...CORE_PATHS.map((path) => absoluteUrl(path)),
    ...rotate,
  ].filter((url, i, arr) => arr.indexOf(url) === i);

  for (let i = 0; i < scanUrls.length; i += 6) {
    const batch = scanUrls.slice(i, i + 6);
    const pages = await Promise.all(
      batch.map(async (url) => {
        try {
          const page = await fetchText(url);
          return { url, ...page };
        } catch (err) {
          return {
            url,
            res: null,
            text: "",
            error: err instanceof Error ? err.message : "fetch failed",
          };
        }
      }),
    );

    for (const page of pages) {
      if (!page.res) {
        issues.push({
          url: page.url,
          code: "http_error",
          detail: page.error || "fetch failed",
          autoFixed: false,
        });
        continue;
      }
      if (page.res.status >= 300 && page.res.status < 400) {
        issues.push({
          url: page.url,
          code: "redirected",
          detail: `Sitemap/core URL redirected (${page.res.status}) to ${page.res.headers.get("location") || "unknown"}`,
          autoFixed: false,
        });
        continue;
      }
      if (page.res.status !== 200) {
        issues.push({
          url: page.url,
          code: "http_error",
          detail: `HTTP ${page.res.status}`,
          autoFixed: false,
        });
        continue;
      }

      const signals = pageSignals(page.text, page.res.headers);
      if (signals.noindex) {
        issues.push({
          url: page.url,
          code: "noindex",
          detail: "Indexable URL is marked noindex",
          autoFixed: false,
        });
      }
      if (!signals.canonical) {
        issues.push({
          url: page.url,
          code: "missing_canonical",
          detail: "No canonical tag",
          autoFixed: false,
        });
      } else if (normalizeUrl(signals.canonical) !== normalizeUrl(page.url)) {
        issues.push({
          url: page.url,
          code: "canonical_mismatch",
          detail: `Canonical points to ${signals.canonical}`,
          autoFixed: false,
        });
      }
    }
  }

  const revalidateTargets = [
    ...new Set(
      issues
        .filter((issue) =>
          ["canonical_mismatch", "missing_canonical", "noindex", "http_error"].includes(
            issue.code,
          ),
        )
        .map((issue) => pathFromUrl(issue.url)),
    ),
  ];
  for (const path of revalidateTargets) {
    try {
      revalidatePath(path);
    } catch {
      // revalidatePath is unavailable outside a Next request in some runtimes.
    }
  }
  try {
    revalidatePath("/sitemap.xml");
    revalidatePath("/robots.txt");
  } catch {
    // ignore
  }
  if (revalidateTargets.length) {
    notes.push(`Revalidated ${revalidateTargets.length} path(s) after index issues.`);
    for (const path of CORE_PATHS) {
      const url = absoluteUrl(path);
      try {
        const page = await fetchText(url);
        if (page.res.status !== 200) continue;
        const signals = pageSignals(page.text, page.res.headers);
        const canonicalOk =
          Boolean(signals.canonical) &&
          normalizeUrl(signals.canonical) === normalizeUrl(url);
        if (!signals.noindex && canonicalOk) {
          for (const issue of issues) {
            if (
              issue.url === url &&
              ["canonical_mismatch", "missing_canonical", "noindex"].includes(
                issue.code,
              )
            ) {
              issue.autoFixed = true;
            }
          }
        }
      } catch {
        // Keep the original issue if the recheck fails.
      }
    }
  }

  let sitemapSubmitted = false;
  let sitemapSubmitError: string | undefined;
  const sitemapHealthy = !issues.some(
    (issue) => issue.code === "sitemap_missing" || issue.url === sitemapUrl,
  );
  let gsc: { token: string; siteUrl: string; canWrite: boolean } | null = null;
  if (gscReportConfigured()) {
    try {
      const token = await gscToken();
      if (!token) throw new Error("Could not obtain Search Console access token");
      const property = await resolveGscProperty(token);
      if (property.error) {
        sitemapSubmitError = property.error;
        notes.push(property.error);
      } else {
        gsc = { token, siteUrl: property.siteUrl, canWrite: property.canWrite };
      }
    } catch (err) {
      sitemapSubmitError = err instanceof Error ? err.message : "Search Console login failed";
      notes.push(`Search Console connection failed: ${sitemapSubmitError}`);
    }
  } else {
    notes.push("Search Console is not configured — on-site scan ran without Google inspect/submit.");
  }

  if (gsc && sitemapHealthy) {
    const submitted = gsc.canWrite
      ? await submitSitemap(sitemapUrl, gsc.token, gsc.siteUrl).catch((err: unknown) => ({
          ok: false as const,
          error: err instanceof Error ? err.message : "sitemap submit failed",
        }))
      : {
          ok: false as const,
          error: `Service account needs Full access on ${gsc.siteUrl} to resubmit the sitemap.`,
        };
    sitemapSubmitted = submitted.ok;
    if (!submitted.ok) {
      sitemapSubmitError = submitted.error;
      notes.push(submitted.error);
    } else {
      notes.push(`Resubmitted sitemap.xml to Google Search Console (${gsc.siteUrl}).`);
    }
  }

  let inspected = 0;
  if (gsc) {
    const { token, siteUrl } = gsc;
    const inspectList = [
      ...CORE_PATHS.map((path) => absoluteUrl(path)),
      ...issues.slice(0, 5).map((issue) => issue.url),
    ]
      .filter((url, i, arr) => arr.indexOf(url) === i)
      .slice(0, 13);

    // Each inspection takes several seconds; run them together to stay inside the proxy timeout.
    const inspections = await Promise.all(
      inspectList.map(async (url) => ({
        url,
        inspection: await inspectUrl(url, token, siteUrl).catch((err: unknown) => ({
          error: err instanceof Error ? err.message : "inspect failed",
        })),
      })),
    );

    let indexedCount = 0;
    let inspectError = "";
    for (const { url, inspection } of inspections) {
      if ("error" in inspection) {
        inspectError ||= inspection.error || "URL Inspection unavailable";
        continue;
      }
      inspected += 1;
      const coverage = inspection.result.coverageState || "";
      const googleCanonical = inspection.result.googleCanonical || "";
      const indexed =
        inspection.result.verdict === "PASS" ||
        (/indexed/i.test(coverage) && !/not indexed/i.test(coverage));
      if (indexed) indexedCount += 1;
      if (coverage && !indexed) {
        issues.push({
          url,
          code: "gsc_not_indexed",
          detail: coverage,
          autoFixed: sitemapSubmitted,
        });
      }
      if (
        googleCanonical &&
        normalizeUrl(googleCanonical) !== normalizeUrl(url)
      ) {
        issues.push({
          url,
          code: "gsc_canonical_google",
          detail: `Google chose canonical ${googleCanonical}`,
          autoFixed: false,
        });
      }
    }
    notes.push(`Google URL Inspection: ${indexedCount}/${inspected} checked page(s) indexed.`);
    if (inspectError) notes.push(`URL Inspection error: ${inspectError}`);
  }

  const report: IndexFixReport = {
    checkedAt: new Date().toISOString(),
    scanned: scanUrls.length,
    sitemapUrlCount: sitemapLocs.length,
    issues,
    fixed: issues.filter((issue) => issue.autoFixed).length,
    sitemapSubmitted,
    sitemapSubmitError,
    inspected,
    gscConfigured: gscReportConfigured(),
    notes,
  };
  await persistRun(report);
  return report;
}

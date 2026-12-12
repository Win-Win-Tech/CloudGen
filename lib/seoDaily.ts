import { listDailyBlogPosts } from "@/lib/dailyBlog";
import { absoluteUrl, BLOG_POSTS, PRODUCT_PILLARS } from "@/lib/seo";
import { SEO_COUNTRIES } from "@/lib/seoCountries";
import { SEO_KEYWORD_CLUSTERS, type KeywordCluster } from "@/lib/seoKeywords";
import { getSolutionsCampaignPack } from "@/lib/solutionsCampaignDaily";

export type UrlHealth = {
  path: string;
  url: string;
  status: number | null;
  ok: boolean;
  finalUrl?: string;
  error?: string;
};

const CORE_PATHS = [
  "/",
  "/about",
  "/solutions",
  "/pricing",
  "/contact",
  "/blog",
  "/app",
  "/demo",
  "/privacy",
  "/sitemap.xml",
  "/robots.txt",
  "/campaigns",
  "/campaigns/face-biometric-attendance",
  "/campaigns/qr-checkpoint-patrol",
  "/campaigns/visitor-management",
  "/campaigns/anpr-boom-barrier",
  "/campaigns/cctv-ai",
  "/campaigns/cctv-ai/people-incident-sos",
  "/campaigns/cctv-ai/people-demographics-sos",
  "/campaigns/cctv-ai/vehicle-overspeed-sos",
  "/campaigns/cctv-ai/anpr-extract-sos",
  "/campaigns/cctv-ai/vehicle-count-sos",
  "/campaigns/cctv-ai/table-cleanliness-sos",
  "/campaigns/cctv-ai/waiter-response-sos",
  "/regions",
] as const;

function dayOfYear(d = new Date()) {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const now = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.floor((now - start) / 86_400_000);
}

/** Rotate focus cluster so each day highlights a different keyword set. */
export function focusClusterForToday(d = new Date()): KeywordCluster {
  const idx = dayOfYear(d) % SEO_KEYWORD_CLUSTERS.length;
  return SEO_KEYWORD_CLUSTERS[idx]!;
}

export async function pathsToMonitor(): Promise<string[]> {
  const pillars = PRODUCT_PILLARS.map((p) => `/solutions/${p.slug}`);
  const posts = BLOG_POSTS.map((p) => `/blog/${p.slug}`);
  const todayPack = getSolutionsCampaignPack();
  const todaysBlog = `/blog/${todayPack.blogSlug}`;
  const todaysCountry = `/regions/${todayPack.region.country.slug}`;
  // Sample a rotating slice of country pages so the daily check stays bounded.
  const day = Math.floor(
    (Date.UTC(
      new Date().getUTCFullYear(),
      new Date().getUTCMonth(),
      new Date().getUTCDate(),
    ) -
      Date.UTC(new Date().getUTCFullYear(), 0, 0)) /
      86_400_000,
  );
  const countrySample = SEO_COUNTRIES.filter(
    (_, i) => i % 7 === day % 7,
  ).map((c) => `/regions/${c.slug}`);
  const cctvCountrySample = SEO_COUNTRIES.filter(
    (_, i) => i % 7 === day % 7,
  ).map((c) => `/campaigns/cctv-ai/people-incident-sos/${c.slug}`);
  const recentDaily = await listDailyBlogPosts(14)
    .then((rows) => rows.map((p) => `/blog/${p.slug}`))
    .catch(() => [] as string[]);
  return [
    ...CORE_PATHS,
    ...pillars,
    ...posts,
    todaysBlog,
    todaysCountry,
    ...countrySample,
    ...cctvCountrySample,
    ...recentDaily,
  ].filter((path, i, arr) => arr.indexOf(path) === i);
}

async function checkUrl(path: string): Promise<UrlHealth> {
  const url = absoluteUrl(path);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
      headers: { "User-Agent": "CloudGenSeoDaily/1.0" },
      signal: AbortSignal.timeout(15_000),
    });
    return {
      path,
      url,
      status: res.status,
      ok: res.status >= 200 && res.status < 400,
      finalUrl: res.url,
    };
  } catch (err) {
    return {
      path,
      url,
      status: null,
      ok: false,
      error: err instanceof Error ? err.message : "fetch failed",
    };
  }
}

export async function runSeoHealthCheck() {
  const paths = await pathsToMonitor();
  const results: UrlHealth[] = [];
  // Small batches to avoid hammering the origin
  for (let i = 0; i < paths.length; i += 6) {
    const batch = paths.slice(i, i + 6);
    const chunk = await Promise.all(batch.map(checkUrl));
    results.push(...chunk);
  }
  const failing = results.filter((r) => !r.ok);
  const focus = focusClusterForToday();
  const todayCampaign = getSolutionsCampaignPack();
  return {
    checkedAt: new Date().toISOString(),
    total: results.length,
    okCount: results.length - failing.length,
    failing,
    focus,
    todayCampaign: {
      sequence: `Day ${todayCampaign.sequenceIndex + 1}/4`,
      solutionId: todayCampaign.solutionId,
      region: todayCampaign.region.id,
      country: todayCampaign.region.country.slug,
      countryName: todayCampaign.region.country.name,
      blogSlug: todayCampaign.blogSlug,
      campaignPath: todayCampaign.solution.campaignPath,
      countryPath: `/regions/${todayCampaign.region.country.slug}`,
    },
    gscLinks: {
      performance:
        "https://search.google.com/search-console/performance/search-analytics",
      indexing: "https://search.google.com/search-console/index",
      removals: "https://search.google.com/search-console/removals",
    },
  };
}

export type SeoDailyReport = Awaited<ReturnType<typeof runSeoHealthCheck>>;

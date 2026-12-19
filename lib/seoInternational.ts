import { CCTV_AI_CAMPAIGNS, cctvAiCountryPath } from "@/lib/cctvAiCampaigns";
import { PRODUCT_PILLARS, absoluteUrl } from "@/lib/seo";
import {
  countriesByRegion,
  SEO_COUNTRIES,
  type SeoMacroRegion,
} from "@/lib/seoCountries";
import type { SeoIssue } from "@/lib/seoTechnical";

const REGIONS: SeoMacroRegion[] = ["india", "apac", "emea", "us"];

function dayIndex(d = new Date()) {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const now = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.floor((now - start) / 86_400_000);
}

export function internationalCoverage(sitemapLocs: string[]) {
  const sitemap = new Set(sitemapLocs.map((url) => url.replace(/\/+$/, "")));
  const missing: SeoIssue[] = [];
  const expected: string[] = [];

  for (const country of SEO_COUNTRIES) {
    expected.push(absoluteUrl(`/regions/${country.slug}`));
    for (const pillar of PRODUCT_PILLARS) {
      expected.push(absoluteUrl(`/solutions/${pillar.slug}/${country.slug}`));
    }
    for (const campaign of CCTV_AI_CAMPAIGNS) {
      expected.push(absoluteUrl(cctvAiCountryPath(campaign.slug, country.slug)));
    }
  }

  for (const url of expected) {
    if (!sitemap.has(url.replace(/\/+$/, ""))) {
      missing.push({
        url,
        code: "international_missing_sitemap",
        detail: "International URL is missing from sitemap.xml",
        autoFixed: false,
        objective: "international",
      });
    }
  }

  const byRegion = Object.fromEntries(
    REGIONS.map((region) => [
      region,
      {
        countries: countriesByRegion(region).length,
        sample: countriesByRegion(region)
          .filter((_, i) => i % 4 === dayIndex() % 4)
          .slice(0, 3)
          .map((c) => c.slug),
      },
    ]),
  );

  return {
    countryCount: SEO_COUNTRIES.length,
    expectedUrlCount: expected.length,
    missingCount: missing.length,
    missing: missing.slice(0, 40),
    byRegion,
    sampleUrls: REGIONS.flatMap((region) =>
      countriesByRegion(region)
        .filter((_, i) => i % 4 === dayIndex() % 4)
        .slice(0, 2)
        .flatMap((country) => [
          absoluteUrl(`/regions/${country.slug}`),
          absoluteUrl(`/solutions/face-biometric-attendance/${country.slug}`),
          absoluteUrl(cctvAiCountryPath("people-incident-sos", country.slug)),
        ]),
    ),
  };
}

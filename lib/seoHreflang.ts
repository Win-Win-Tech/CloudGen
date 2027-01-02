import { absoluteUrl } from "@/lib/seo";
import { SEO_COUNTRIES, type SeoCountry } from "@/lib/seoCountries";

/** US state pages share en-US with the United States page, so they stay out of hreflang clusters. */
export const HREFLANG_COUNTRIES = SEO_COUNTRIES.filter(
  (country) => !country.slug.startsWith("usa-"),
);

export function hreflangCode(country: SeoCountry) {
  return country.locales[0].replaceAll("_", "-");
}

export function isUsStateMarket(slug: string) {
  return slug.startsWith("usa-");
}

/**
 * Reciprocal hreflang map for a country-localized URL.
 * `x-default` points at the global (non-country) page.
 */
export function countryHreflangLanguages(
  pathForCountry: (country: SeoCountry) => string,
  xDefaultPath: string,
): Record<string, string> {
  const languages: Record<string, string> = {
    "x-default": absoluteUrl(xDefaultPath),
  };
  for (const country of HREFLANG_COUNTRIES) {
    languages[hreflangCode(country)] = absoluteUrl(pathForCountry(country));
  }
  return languages;
}

export function regionHreflangLanguages() {
  return countryHreflangLanguages(
    (country) => `/regions/${country.slug}`,
    "/regions",
  );
}

export function solutionCountryHreflangLanguages(pillarSlug: string) {
  return countryHreflangLanguages(
    (country) => `/solutions/${pillarSlug}/${country.slug}`,
    `/solutions/${pillarSlug}`,
  );
}

export function cctvCountryHreflangLanguages(campaignSlug: string) {
  return countryHreflangLanguages(
    (country) => `/campaigns/cctv-ai/${campaignSlug}/${country.slug}`,
    `/campaigns/cctv-ai/${campaignSlug}`,
  );
}

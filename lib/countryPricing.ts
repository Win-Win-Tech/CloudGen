/**
 * Country list prices for APAC, EMEA and US markets.
 * Monthly amounts follow local software price levels.
 * Annual billing charges 10 months, so the last 2 months are free.
 * India keeps the published INR rate card.
 */

import { getSeoCountry, SEO_COUNTRIES, type SeoCountry } from "@/lib/seoCountries";
import {
  annualFromMonthly,
  formatINR,
  getPackage,
  quotePackage,
  SOLUTION_PACKAGES,
  usdToInr,
  type PackageBilling,
  type PackageQty,
  type SolutionPackageId,
} from "@/lib/solutions";

export type PaidPackageId = Exclude<
  SolutionPackageId,
  "vision-ai" | "industry" | "custom"
>;

/** US competitive monthly list price for the published starter capacity. */
export const US_PACKAGE_MONTHLY_USD: Record<PaidPackageId, number> = {
  face: 57,
  "qr-patrol": 249,
  visitor: 359,
  vehicle: 43,
  "workforce-duo": 279,
  "gate-duo": 355,
  "site-ops": 629,
};

/**
 * Local monthly prices where a competitor publishes that country's currency.
 * Other packages in these countries stay on the US list converted by market factor and FX.
 */
const LOCAL_MONTHLY_OVERRIDE: Record<string, Partial<Record<PaidPackageId, number>>> = {
  "united-kingdom": { visitor: 41, vehicle: 37 },
  "united-arab-emirates": { vehicle: 29 },
  "saudi-arabia": { vehicle: 30 },
  qatar: { vehicle: 29 },
  kuwait: { vehicle: 2 },
  bahrain: { vehicle: 2.5 },
  oman: { vehicle: 2.5 },
};

const WORKFORCE_RATIO = 279 / (57 + 249);
const GATE_RATIO = 355 / (359 + 43);
const SITE_RATIO = 629 / (57 + 249 + 359 + 43);

export const US_PACKAGE_SETUP_USD: Record<PaidPackageId, number> = {
  face: 29,
  "qr-patrol": 29,
  visitor: 39,
  vehicle: 39,
  "workforce-duo": 49,
  "gate-duo": 59,
  "site-ops": 89,
};

/** Local software price level relative to the US list. */
const MARKET_FACTOR: Record<string, number> = {
  india: 1,
  australia: 1.02,
  "new-zealand": 0.94,
  singapore: 0.98,
  malaysia: 0.68,
  indonesia: 0.52,
  philippines: 0.54,
  thailand: 0.58,
  vietnam: 0.5,
  japan: 0.93,
  "south-korea": 0.86,
  "hong-kong": 0.95,
  taiwan: 0.74,
  cambodia: 0.48,
  myanmar: 0.44,
  brunei: 0.8,
  laos: 0.44,
  mongolia: 0.5,
  "papua-new-guinea": 0.52,
  fiji: 0.56,
  bangladesh: 0.46,
  "sri-lanka": 0.48,
  nepal: 0.45,
  maldives: 0.72,
  pakistan: 0.46,
  "united-arab-emirates": 0.92,
  "saudi-arabia": 0.84,
  qatar: 0.92,
  kuwait: 0.86,
  bahrain: 0.82,
  oman: 0.8,
  "united-kingdom": 0.96,
  ireland: 0.94,
  germany: 0.94,
  france: 0.9,
  netherlands: 0.94,
  belgium: 0.9,
  spain: 0.8,
  italy: 0.82,
  portugal: 0.74,
  switzerland: 1.15,
  austria: 0.9,
  sweden: 0.94,
  norway: 1.12,
  denmark: 0.96,
  finland: 0.9,
  poland: 0.66,
  "czech-republic": 0.72,
  romania: 0.62,
  greece: 0.74,
  turkey: 0.58,
  israel: 0.9,
  egypt: 0.48,
  "south-africa": 0.62,
  nigeria: 0.5,
  kenya: 0.52,
  ghana: 0.5,
  morocco: 0.54,
  "united-states": 1,
  canada: 0.95,
  "usa-california": 1.04,
  "usa-texas": 0.98,
  "usa-new-york": 1.06,
  "usa-florida": 0.98,
  "usa-illinois": 1,
  "usa-georgia": 0.96,
  "usa-arizona": 0.97,
  "usa-washington": 1.03,
};

/** Approximate local currency units per 1 USD, used to publish local list prices. */
const PER_USD: Record<string, number> = {
  USD: 1,
  INR: 92.97,
  AUD: 1.54,
  NZD: 1.68,
  SGD: 1.34,
  MYR: 4.45,
  IDR: 16200,
  PHP: 58,
  THB: 34.5,
  VND: 25400,
  JPY: 152,
  KRW: 1380,
  HKD: 7.8,
  TWD: 32,
  MMK: 2100,
  BND: 1.34,
  LAK: 21800,
  MNT: 3450,
  PGK: 4,
  FJD: 2.25,
  BDT: 122,
  LKR: 300,
  NPR: 136,
  PKR: 278,
  AED: 3.67,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.307,
  BHD: 0.376,
  OMR: 0.385,
  GBP: 0.79,
  EUR: 0.92,
  CHF: 0.88,
  SEK: 10.5,
  NOK: 10.8,
  DKK: 6.9,
  PLN: 3.95,
  CZK: 23,
  RON: 4.6,
  TRY: 34,
  ILS: 3.7,
  EGP: 49,
  ZAR: 18.2,
  NGN: 1550,
  KES: 129,
  GHS: 15.5,
  MAD: 9.9,
  CAD: 1.38,
};

const THREE_DECIMAL = new Set(["KWD", "BHD", "OMR"]);
const LARGE_UNIT = new Set([
  "JPY",
  "KRW",
  "IDR",
  "VND",
  "MMK",
  "LAK",
  "MNT",
  "NGN",
  "KES",
  "LKR",
  "PKR",
  "NPR",
  "BDT",
  "HUF",
]);

export function isPaidPackageId(id: string): id is PaidPackageId {
  return id in US_PACKAGE_MONTHLY_USD;
}

export function marketFactor(countrySlug: string) {
  return MARKET_FACTOR[countrySlug] ?? 0.8;
}

export function currencyPerUsd(currency: string) {
  return PER_USD[currency] ?? 1;
}

export function roundLocalAmount(amount: number, currency: string) {
  if (THREE_DECIMAL.has(currency)) {
    return Math.max(0.5, Math.round(amount * 2) / 2);
  }
  if (LARGE_UNIT.has(currency)) {
    const step = amount >= 100000 ? 1000 : amount >= 10000 ? 100 : 10;
    return Math.max(step, Math.round(amount / step) * step);
  }
  if (amount >= 1000) return Math.max(10, Math.round(amount / 10) * 10);
  return Math.max(1, Math.round(amount));
}

function localFromUsd(usd: number, currency: string) {
  return roundLocalAmount(usd * currencyPerUsd(currency), currency);
}

function bundleStep(currency: string) {
  if (THREE_DECIMAL.has(currency)) return 0.5;
  if (LARGE_UNIT.has(currency)) return 10;
  return 1;
}

export function countryMonthlyPrice(countrySlug: string, packageId: PaidPackageId) {
  const country = getSeoCountry(countrySlug);
  if (!country || country.region === "india" || countrySlug === "india") {
    return getPackage(packageId).inrMonthly ?? 0;
  }
  const factor = marketFactor(countrySlug);
  const raw = localFromUsd(US_PACKAGE_MONTHLY_USD[packageId] * factor, country.currencyHint);
  return raw;
}

function monthlyMap(countrySlug: string) {
  const country = getSeoCountry(countrySlug);
  const currency = country?.currencyHint || "USD";
  const prices = {
    face: countryMonthlyPrice(countrySlug, "face"),
    "qr-patrol": countryMonthlyPrice(countrySlug, "qr-patrol"),
    visitor: countryMonthlyPrice(countrySlug, "visitor"),
    vehicle: countryMonthlyPrice(countrySlug, "vehicle"),
    "workforce-duo": countryMonthlyPrice(countrySlug, "workforce-duo"),
    "gate-duo": countryMonthlyPrice(countrySlug, "gate-duo"),
    "site-ops": countryMonthlyPrice(countrySlug, "site-ops"),
  };
  if (!country || country.slug === "india") return prices;
  const override = LOCAL_MONTHLY_OVERRIDE[country.slug];
  if (override) {
    for (const [id, amount] of Object.entries(override) as [PaidPackageId, number][]) {
      prices[id] = amount;
    }
    prices["workforce-duo"] = roundLocalAmount(
      (prices.face + prices["qr-patrol"]) * WORKFORCE_RATIO,
      currency,
    );
    prices["gate-duo"] = roundLocalAmount((prices.visitor + prices.vehicle) * GATE_RATIO, currency);
    prices["site-ops"] = roundLocalAmount(
      (prices.face + prices["qr-patrol"] + prices.visitor + prices.vehicle) * SITE_RATIO,
      currency,
    );
  }
  const step = bundleStep(currency);
  const workforceCap = prices.face + prices["qr-patrol"] - step;
  const gateCap = prices.visitor + prices.vehicle - step;
  const siteCap = prices.face + prices["qr-patrol"] + prices.visitor + prices.vehicle - step;
  if (prices["workforce-duo"] >= workforceCap) prices["workforce-duo"] = Math.max(step, workforceCap);
  if (prices["gate-duo"] >= gateCap) prices["gate-duo"] = Math.max(step, gateCap);
  if (prices["site-ops"] >= siteCap) prices["site-ops"] = Math.max(step, siteCap);
  return prices;
}

export function countrySetupPrice(countrySlug: string, packageId: PaidPackageId) {
  const country = getSeoCountry(countrySlug);
  if (!country || country.slug === "india") return getPackage(packageId).inrSetup ?? 0;
  return localFromUsd(US_PACKAGE_SETUP_USD[packageId] * marketFactor(countrySlug), country.currencyHint);
}

export function formatCountryMoney(amount: number, currency: string) {
  const digits = THREE_DECIMAL.has(currency) ? 3 : 0;
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: digits,
      minimumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export type CountryPackagePrice = {
  packageId: SolutionPackageId;
  name: string;
  solutions: string[];
  unitLimit: string;
  quoteOnly: boolean;
  currency: string;
  monthly: number | null;
  annual: number | null;
  setup: number | null;
  monthlyLabel: string;
  annualLabel: string;
};

export function countryPackagePrices(countrySlug: string): CountryPackagePrice[] {
  const country = getSeoCountry(countrySlug);
  const currency = country?.slug === "india" ? "INR" : country?.currencyHint || "USD";
  const monthly = monthlyMap(countrySlug);
  return SOLUTION_PACKAGES.map((pkg) => {
    if (pkg.quoteOnly || !isPaidPackageId(pkg.id)) {
      return {
        packageId: pkg.id,
        name: pkg.name,
        solutions: pkg.solutionIds,
        unitLimit: pkg.unitLimit,
        quoteOnly: true,
        currency,
        monthly: null,
        annual: null,
        setup: null,
        monthlyLabel: "Custom quote",
        annualLabel: "Custom quote",
      };
    }
    const month = monthly[pkg.id];
    const annual = annualFromMonthly(month);
    const setup = countrySetupPrice(countrySlug, pkg.id);
    const format = currency === "INR" ? formatINR : (n: number) => formatCountryMoney(n, currency);
    return {
      packageId: pkg.id,
      name: pkg.name,
      solutions: pkg.solutionIds,
      unitLimit: pkg.unitLimit,
      quoteOnly: false,
      currency,
      monthly: month,
      annual,
      setup,
      monthlyLabel: format(month),
      annualLabel: format(annual),
    };
  });
}

export function countryStartingPrice(countrySlug: string, pillarSlug: string) {
  const map: Record<string, PaidPackageId> = {
    "face-biometric-attendance": "face",
    "qr-checkpoint-guard-tour": "qr-patrol",
    "visitor-management-system": "visitor",
    "vehicle-management-system": "vehicle",
  };
  const packageId = map[pillarSlug];
  if (!packageId) return null;
  return countryPackagePrices(countrySlug).find((row) => row.packageId === packageId) ?? null;
}

function localToInr(amount: number, currency: string) {
  const usd = amount / currencyPerUsd(currency);
  return Math.max(1, usdToInr(usd));
}

function scaleQuote(
  packageId: SolutionPackageId,
  billing: PackageBilling,
  qty?: Partial<PackageQty> & { sites?: number },
) {
  const base = quotePackage(packageId, billing, undefined, "INR");
  const scaled = quotePackage(packageId, billing, qty, "INR");
  const pkg = getPackage(packageId);
  const basePeriod = billing === "annual" ? pkg.inrAnnual : pkg.inrMonthly;
  const ratio =
    basePeriod && scaled.inrPeriod != null && basePeriod > 0 ? scaled.inrPeriod / basePeriod : 1;
  const setupRatio =
    pkg.inrSetup && scaled.inrSetup != null && pkg.inrSetup > 0 ? scaled.inrSetup / pkg.inrSetup : 1;
  return { base, scaled, ratio, setupRatio };
}

export function quoteUsPackage(
  packageId: SolutionPackageId,
  billing: PackageBilling,
  qty?: Partial<PackageQty> & { sites?: number },
) {
  const { scaled, ratio, setupRatio } = scaleQuote(packageId, billing, qty);
  if (scaled.needsQuote || !isPaidPackageId(packageId)) {
    return { ...scaled, localPeriod: null, localSetup: null, localCurrency: "USD", countrySlug: "united-states" };
  }
  const monthly = US_PACKAGE_MONTHLY_USD[packageId];
  const scaledMonthly = Math.max(1, Math.round(monthly * ratio));
  const periodUsd = billing === "annual" ? annualFromMonthly(scaledMonthly) : scaledMonthly;
  const setupUsd = Math.max(1, Math.round(US_PACKAGE_SETUP_USD[packageId] * setupRatio));
  const inrPeriod = usdToInr(periodUsd);
  const inrSetup = usdToInr(setupUsd);
  const inrSubtotal = inrPeriod + inrSetup;
  return {
    ...scaled,
    currency: "USD" as const,
    taxMode: "lut" as const,
    usdPeriod: periodUsd,
    usdSetup: setupUsd,
    usdListPeriod: periodUsd,
    inrPeriod,
    inrSetup,
    inrListPeriod: inrPeriod,
    inrSubtotal,
    inrGst: 0,
    inrDue: inrSubtotal,
    localPeriod: periodUsd,
    localSetup: setupUsd,
    localCurrency: "USD",
    countrySlug: "united-states",
  };
}

export function quoteCountryPackage(
  countrySlug: string,
  packageId: SolutionPackageId,
  billing: PackageBilling,
  qty?: Partial<PackageQty> & { sites?: number },
) {
  const country = getSeoCountry(countrySlug);
  if (!country || country.slug === "india") {
    const india = quotePackage(packageId, billing, qty, "INR");
    return {
      ...india,
      localPeriod: india.inrPeriod,
      localSetup: india.inrSetup,
      localCurrency: "INR",
      countrySlug: "india",
    };
  }
  if (country.region === "us" && country.currencyHint === "USD" && country.slug === "united-states") {
    return quoteUsPackage(packageId, billing, qty);
  }
  const { scaled, ratio, setupRatio } = scaleQuote(packageId, billing, qty);
  if (scaled.needsQuote || !isPaidPackageId(packageId)) {
    return {
      ...scaled,
      localPeriod: null,
      localSetup: null,
      localCurrency: country.currencyHint,
      countrySlug: country.slug,
    };
  }
  const month = monthlyMap(country.slug)[packageId];
  const scaledMonthly = Math.max(
    bundleStep(country.currencyHint),
    roundLocalAmount(month * ratio, country.currencyHint),
  );
  const localPeriod = billing === "annual" ? annualFromMonthly(scaledMonthly) : scaledMonthly;
  const localSetup = Math.max(
    bundleStep(country.currencyHint),
    roundLocalAmount(countrySetupPrice(country.slug, packageId) * setupRatio, country.currencyHint),
  );
  const usdPeriod = Math.max(1, Math.round(localPeriod / currencyPerUsd(country.currencyHint)));
  const usdSetup = Math.max(1, Math.round(localSetup / currencyPerUsd(country.currencyHint)));
  const inrPeriod = localToInr(localPeriod, country.currencyHint);
  const inrSetup = localToInr(localSetup, country.currencyHint);
  const inrSubtotal = inrPeriod + inrSetup;
  return {
    ...scaled,
    currency: "USD" as const,
    taxMode: "lut" as const,
    usdPeriod,
    usdSetup,
    usdListPeriod: usdPeriod,
    inrPeriod,
    inrSetup,
    inrListPeriod: inrPeriod,
    inrSubtotal,
    inrGst: 0,
    inrDue: inrSubtotal,
    localPeriod,
    localSetup,
    localCurrency: country.currencyHint,
    countrySlug: country.slug,
  };
}

export function quoteMarketPackage(
  packageId: SolutionPackageId,
  billing: PackageBilling,
  qty: Partial<PackageQty> & { sites?: number } | undefined,
  currency: "INR" | "USD",
  countrySlug?: string | null,
) {
  if (countrySlug && getSeoCountry(countrySlug)) {
    if (countrySlug === "india" && currency === "USD") return quoteUsPackage(packageId, billing, qty);
    return quoteCountryPackage(countrySlug, packageId, billing, qty);
  }
  if (currency === "USD") return quoteUsPackage(packageId, billing, qty);
  const india = quotePackage(packageId, billing, qty, "INR");
  return {
    ...india,
    localPeriod: india.inrPeriod,
    localSetup: india.inrSetup,
    localCurrency: "INR",
    countrySlug: "india",
  };
}

export function pricingCountries(): SeoCountry[] {
  return SEO_COUNTRIES;
}

export function formatQuoteAmount(
  quote: { localPeriod?: number | null; localCurrency?: string; inrPeriod?: number | null },
  amount: number | null | undefined,
) {
  if (amount == null) return "";
  if (!quote.localCurrency || quote.localCurrency === "INR") return formatINR(amount);
  return formatCountryMoney(amount, quote.localCurrency);
}

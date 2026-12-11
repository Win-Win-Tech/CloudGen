/**
 * Target keywords for organic ranking + manual SERP checks.
 * Prefer exact-match searches in an incognito window (local locale / English).
 * Clusters cover India plus APAC, EMEA and US buyer queries — including
 * per-country pages under /regions.
 */

import {
  allCountryKeywords,
  countriesByRegion,
  SEO_COUNTRIES,
} from "@/lib/seoCountries";

export type KeywordCluster = {
  cluster: string;
  intent: "brand" | "product" | "local" | "comparison" | "guide";
  keywords: string[];
  primaryUrl: string;
};

function countryCluster(
  region: "apac" | "emea" | "us",
  label: string,
): KeywordCluster {
  const countries = countriesByRegion(region);
  return {
    cluster: label,
    intent: "local",
    primaryUrl: "/regions",
    keywords: countries.flatMap((c) => [
      `guard tour system ${c.shortName}`,
      `visitor management system ${c.shortName}`,
      `face biometric attendance ${c.shortName}`,
      `ANPR boom barrier ${c.shortName}`,
    ]).slice(0, 40),
  };
}

export const SEO_KEYWORD_CLUSTERS: KeywordCluster[] = [
  {
    cluster: "Brand",
    intent: "brand",
    primaryUrl: "/",
    keywords: [
      "CloudGen Technologies",
      "CloudGen Technologies Madurai",
      "SmartPatrol",
      "Smart Patrol app",
      "Guards app CloudGen",
      "com.guards.app",
      "cloudgentechnologies.com",
    ],
  },
  {
    cluster: "Guard tour / QR checkpoint",
    intent: "product",
    primaryUrl: "/solutions/qr-checkpoint-guard-tour",
    keywords: [
      "guard tour system India",
      "QR checkpoint patrol software",
      "security guard patrolling app",
      "QR code checkpoint scanning system",
      "guard tour patrolling software",
      "digital guard tour system",
      "security patrol checkpoint app",
      "guard monitoring system India",
      "NFC QR guard tour",
      "patrol management software India",
    ],
  },
  {
    cluster: "Face biometric attendance",
    intent: "product",
    primaryUrl: "/solutions/face-biometric-attendance",
    keywords: [
      "face biometric attendance software",
      "face biometric attendance software India",
      "geofence attendance app India",
      "guard attendance system",
      "face recognition attendance app",
      "mobile face attendance system",
      "geofence face attendance",
      "security guard attendance app",
      "biometric attendance for security staff",
      "workforce attendance app India",
    ],
  },
  {
    cluster: "Visitor management",
    intent: "product",
    primaryUrl: "/solutions/visitor-management-system",
    keywords: [
      "visitor management system India",
      "visitor management for society",
      "digital visitor pass software",
      "apartment visitor management system",
      "society gate visitor system",
      "visitor management system for residential society",
      "visitor entry management software",
      "digital visitor register India",
    ],
  },
  {
    cluster: "Vehicle / gate",
    intent: "product",
    primaryUrl: "/solutions/vehicle-management-system",
    keywords: [
      "vehicle management system",
      "vehicle entry exit software",
      "ANPR boom barrier India",
      "gate vehicle tracking India",
      "vehicle entry exit management system",
      "parking vehicle log software",
      "factory gate vehicle management",
      "campus vehicle entry system",
      "vehicle blacklist whitelist alert",
      "ANPR check in check out overstay",
      "mobile ANPR gate India",
    ],
  },
  {
    cluster: "CCTV Vision AI",
    intent: "product",
    primaryUrl: "/solutions/vision-ai-cctv",
    keywords: [
      "CCTV attendance system",
      "ANPR software India",
      "CCTV people counting",
      "ID card OCR",
      "automatic number plate recognition India",
      "CCTV AI attendance",
      "vision AI security cameras India",
    ],
  },
  {
    cluster: "Local Madurai / Tamil Nadu",
    intent: "local",
    primaryUrl: "/blog/security-operations-software-madurai",
    keywords: [
      "security operations Madurai",
      "security software Madurai",
      "guard management Tamil Nadu",
      "visitor management Madurai",
      "CloudGen Madurai",
      "SmartPatrol Madurai",
      "security company software Tamil Nadu",
      "guard tour system Madurai",
    ],
  },
  {
    cluster: "Packages / commercial",
    intent: "product",
    primaryUrl: "/pricing",
    keywords: [
      "SmartPatrol pricing",
      "Smart Patrol packages",
      "guard tour software pricing India",
      "security workforce software subscription",
      "Site Ops Suite SmartPatrol",
      "Workforce Duo SmartPatrol",
    ],
  },
  {
    cluster: "Guides / comparison",
    intent: "guide",
    primaryUrl: "/blog",
    keywords: [
      "how QR checkpoint patrol works",
      "guard tour compliance checklist India",
      "CCTV attendance vs mobile face attendance",
      "visitor management for apartments India",
      "face biometric attendance for security guards",
      "best guard tour app India",
      "security guard management software India",
    ],
  },
  {
    cluster: "Category / competitor-style",
    intent: "comparison",
    primaryUrl: "/blog/security-guard-management-software-india",
    keywords: [
      "security guard management software India",
      "workforce security app India",
      "facility security software India",
      "security operations software India",
      "patrol management system for security agencies",
      "best guard tour app India",
      "best visitor management system for society India",
    ],
  },
  {
    cluster: "APAC — Malaysia / Singapore / Australia",
    intent: "local",
    primaryUrl: "/blog/guard-tour-system-malaysia-singapore",
    keywords: [
      "guard tour system Malaysia",
      "guard tour system Singapore",
      "QR checkpoint patrol software Malaysia",
      "security guard patrolling app Singapore",
      "patrol management software APAC",
      "face biometric attendance software Australia",
      "geofence attendance app Australia",
      "visitor management system Singapore",
      "digital visitor pass Singapore",
      "condo visitor management Singapore",
      "workforce attendance software APAC",
    ],
  },
  {
    cluster: "EMEA — UAE / Saudi / UK / Europe",
    intent: "local",
    primaryUrl: "/blog/guard-tour-software-uae-saudi",
    keywords: [
      "guard tour system UAE",
      "guard tour software Saudi Arabia",
      "QR checkpoint patrol Dubai",
      "security guard patrolling app UAE",
      "patrol management software Middle East",
      "security operations software UK",
      "guard tour system UK",
      "security guard management software UK",
      "ANPR software Europe",
      "ANPR boom barrier Europe",
      "vehicle entry exit software Europe",
      "facility security software UK",
    ],
  },
  {
    cluster: "US — guard tour / attendance / visitor",
    intent: "local",
    primaryUrl: "/blog/best-guard-tour-app-usa",
    keywords: [
      "best guard tour app USA",
      "guard tour system USA",
      "QR checkpoint patrol software USA",
      "security guard patrolling app United States",
      "patrol management software USA",
      "face recognition attendance software USA",
      "geofence attendance app USA",
      "security guard attendance system USA",
      "visitor management system USA",
      "visitor management software United States",
      "office visitor management system USA",
      "security guard management software USA",
    ],
  },
  {
    cluster: "APAC — face / visitor / ANPR vehicle",
    intent: "local",
    primaryUrl: "/blog/anpr-vehicle-management-apac",
    keywords: [
      "face recognition attendance app Malaysia",
      "geofence attendance app Singapore",
      "digital visitor pass Malaysia",
      "visitor management system Australia",
      "ANPR boom barrier Malaysia",
      "vehicle entry exit software Singapore",
      "ANPR software Australia",
      "gate vehicle management APAC",
      "CCTV ANPR boom barrier Singapore",
      "automatic number plate recognition Malaysia",
    ],
  },
  {
    cluster: "EMEA — face / visitor / ANPR vehicle",
    intent: "local",
    primaryUrl: "/blog/face-biometric-attendance-uae",
    keywords: [
      "face biometric attendance software UAE",
      "face recognition attendance UK",
      "geofence attendance app Saudi Arabia",
      "security guard attendance system Europe",
      "visitor management system UAE",
      "visitor management software UK",
      "digital visitor pass Dubai",
      "office visitor management Europe",
      "vehicle entry exit software UAE",
      "gate vehicle management UK",
      "ANPR boom barrier Dubai",
    ],
  },
  {
    cluster: "US — ANPR / boom barrier / vehicle",
    intent: "local",
    primaryUrl: "/blog/anpr-vehicle-management-usa",
    keywords: [
      "ANPR boom barrier USA",
      "vehicle entry exit software United States",
      "automatic number plate recognition software USA",
      "parking vehicle log software USA",
      "gate vehicle management USA",
      "license plate recognition boom barrier USA",
      "campus vehicle entry system USA",
      "vehicle blacklist whitelist alert USA",
    ],
  },
  countryCluster("apac", "APAC — all countries"),
  countryCluster("emea", "EMEA — all countries"),
  countryCluster("us", "US & North America — all markets"),
  {
    cluster: "Country landing pages",
    intent: "local",
    primaryUrl: "/regions",
    keywords: [
      "SmartPatrol APAC countries",
      "SmartPatrol EMEA countries",
      "SmartPatrol USA states",
      "security operations software international",
      "guard tour system worldwide",
      ...SEO_COUNTRIES.slice(0, 12).map((c) => `SmartPatrol ${c.shortName}`),
    ],
  },
];

/** Flat unique list for meta keywords + checklists. */
export const ALL_SEO_KEYWORDS: string[] = Array.from(
  new Set([
    ...SEO_KEYWORD_CLUSTERS.flatMap((c) => c.keywords),
    ...allCountryKeywords(),
  ]),
);

/**
 * Priority product / Tamil Nadu search themes for the daily SEO digest.
 * The email lists GSC queries that match these seeds or are closely related.
 */
export const SEO_DIGEST_FOCUS_SEEDS: string[] = [
  "face biometric mobile app tamilnadu",
  "qr code checkpoint scanning & patrolling system face biometric attendance",
  "qr code checkpoint scan patrolling",
  "qr pass visitor management tamilnadu",
  "cctv anpr vehicle management system tamilnadu",
  "cctv anpr boom barrier vehicle management system tamilnadu",
  "cctv anpr boom barrier auto gate open close vehicle management system tamilnadu",
  "guard tour system Malaysia",
  "guard tour system UAE",
  "best guard tour app USA",
  "visitor management system Singapore",
  "face biometric attendance software Australia",
  "face biometric attendance software UAE",
  "ANPR boom barrier Malaysia",
  "ANPR boom barrier USA",
  "ANPR software Europe",
  "guard tour system Indonesia",
  "guard tour system Philippines",
  "guard tour system Germany",
  "visitor management system Canada",
  "ANPR boom barrier Qatar",
  "face biometric attendance Japan",
  "visitor management system Netherlands",
  "guard tour system South Africa",
  "ANPR boom barrier California",
];

/** High-priority terms for <meta name="keywords"> (keep focused). */
export const PRIMARY_META_KEYWORDS: string[] = [
  "CloudGen Technologies",
  "SmartPatrol",
  "Guards app",
  "guard tour system India",
  "QR checkpoint patrol software",
  "face biometric attendance software India",
  "geofence attendance app India",
  "visitor management system India",
  "visitor management for society",
  "vehicle entry exit software",
  "CCTV attendance system",
  "ANPR software India",
  "ANPR boom barrier India",
  "security operations Madurai",
  "guard management Tamil Nadu",
  "security guard management software India",
  "guard tour system Malaysia",
  "guard tour system UAE",
  "best guard tour app USA",
  "visitor management system Singapore",
  "face recognition attendance software USA",
  "ANPR boom barrier USA",
  "face biometric attendance software UAE",
  "visitor management software UK",
  "ANPR software Australia",
  "guard tour system Indonesia",
  "guard tour system Germany",
  "visitor management system Canada",
  "ANPR boom barrier Qatar",
  "SmartPatrol APAC",
  "SmartPatrol EMEA",
];

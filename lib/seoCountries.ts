/**
 * Country / market catalog for APAC, EMEA and US SEO.
 * Powers /regions pages, keyword clusters, daily blogs and campaign rotation.
 */

import { site } from "@/lib/site";

export type SeoMacroRegion = "india" | "apac" | "emea" | "us";

export type SeoCountry = {
  slug: string;
  name: string;
  /** Short label for titles / hashtags */
  shortName: string;
  region: SeoMacroRegion;
  /** ISO-ish locale hints for Open Graph */
  locales: string[];
  /** Cities / states called out in copy */
  hubs: string[];
  /** Currency hint shown on pricing CTAs */
  currencyHint: string;
  /** Optional adjective: "Malaysian", "Saudi", … */
  adjective?: string;
};

/** Core solutions targeted on every country page. */
export const COUNTRY_SOLUTION_PHRASES = [
  {
    id: "face-attendance",
    phrase: "face biometric attendance",
    pillarSlug: "face-biometric-attendance",
    campaignPath: "/solutions/face-biometric-attendance",
  },
  {
    id: "qr-patrol",
    phrase: "QR checkpoint guard tour",
    pillarSlug: "qr-checkpoint-guard-tour",
    campaignPath: "/solutions/qr-checkpoint-guard-tour",
  },
  {
    id: "visitor",
    phrase: "visitor management system",
    pillarSlug: "visitor-management-system",
    campaignPath: "/solutions/visitor-management-system",
  },
  {
    id: "vehicle",
    phrase: "ANPR boom barrier vehicle management",
    pillarSlug: "vehicle-management-system",
    campaignPath: "/solutions/vehicle-management-system",
  },
] as const;

export const SEO_COUNTRIES: SeoCountry[] = [
  // --- India (home market) ---
  {
    slug: "india",
    name: "India",
    shortName: "India",
    region: "india",
    locales: ["en_IN", "hi_IN"],
    hubs: ["Madurai", "Chennai", "Bengaluru", "Hyderabad", "Mumbai", "Delhi NCR"],
    currencyHint: "INR",
    adjective: "Indian",
  },

  // --- APAC ---
  {
    slug: "australia",
    name: "Australia",
    shortName: "Australia",
    region: "apac",
    locales: ["en_AU"],
    hubs: ["Sydney", "Melbourne", "Brisbane", "Perth"],
    currencyHint: "AUD",
    adjective: "Australian",
  },
  {
    slug: "new-zealand",
    name: "New Zealand",
    shortName: "New Zealand",
    region: "apac",
    locales: ["en_NZ"],
    hubs: ["Auckland", "Wellington", "Christchurch"],
    currencyHint: "NZD",
  },
  {
    slug: "singapore",
    name: "Singapore",
    shortName: "Singapore",
    region: "apac",
    locales: ["en_SG"],
    hubs: ["CBD", "Jurong", "Changi", "Woodlands"],
    currencyHint: "SGD",
    adjective: "Singaporean",
  },
  {
    slug: "malaysia",
    name: "Malaysia",
    shortName: "Malaysia",
    region: "apac",
    locales: ["en_MY", "ms_MY"],
    hubs: ["Kuala Lumpur", "Penang", "Johor Bahru", "Selangor"],
    currencyHint: "MYR",
    adjective: "Malaysian",
  },
  {
    slug: "indonesia",
    name: "Indonesia",
    shortName: "Indonesia",
    region: "apac",
    locales: ["en_ID", "id_ID"],
    hubs: ["Jakarta", "Surabaya", "Bandung", "Batam"],
    currencyHint: "IDR",
    adjective: "Indonesian",
  },
  {
    slug: "philippines",
    name: "Philippines",
    shortName: "Philippines",
    region: "apac",
    locales: ["en_PH"],
    hubs: ["Metro Manila", "Cebu", "Davao", "Clark"],
    currencyHint: "PHP",
    adjective: "Philippine",
  },
  {
    slug: "thailand",
    name: "Thailand",
    shortName: "Thailand",
    region: "apac",
    locales: ["en_TH", "th_TH"],
    hubs: ["Bangkok", "Chonburi", "Rayong", "Chiang Mai"],
    currencyHint: "THB",
    adjective: "Thai",
  },
  {
    slug: "vietnam",
    name: "Vietnam",
    shortName: "Vietnam",
    region: "apac",
    locales: ["en_VN", "vi_VN"],
    hubs: ["Ho Chi Minh City", "Hanoi", "Da Nang", "Binh Duong"],
    currencyHint: "VND",
    adjective: "Vietnamese",
  },
  {
    slug: "japan",
    name: "Japan",
    shortName: "Japan",
    region: "apac",
    locales: ["en_JP", "ja_JP"],
    hubs: ["Tokyo", "Osaka", "Nagoya", "Yokohama"],
    currencyHint: "JPY",
    adjective: "Japanese",
  },
  {
    slug: "south-korea",
    name: "South Korea",
    shortName: "South Korea",
    region: "apac",
    locales: ["en_KR", "ko_KR"],
    hubs: ["Seoul", "Busan", "Incheon"],
    currencyHint: "KRW",
    adjective: "Korean",
  },
  {
    slug: "hong-kong",
    name: "Hong Kong",
    shortName: "Hong Kong",
    region: "apac",
    locales: ["en_HK", "zh_HK"],
    hubs: ["Central", "Kowloon", "New Territories"],
    currencyHint: "HKD",
  },
  {
    slug: "taiwan",
    name: "Taiwan",
    shortName: "Taiwan",
    region: "apac",
    locales: ["en_TW", "zh_TW"],
    hubs: ["Taipei", "Taichung", "Kaohsiung"],
    currencyHint: "TWD",
  },
  {
    slug: "cambodia",
    name: "Cambodia",
    shortName: "Cambodia",
    region: "apac",
    locales: ["en_KH"],
    hubs: ["Phnom Penh", "Sihanoukville"],
    currencyHint: "USD",
    adjective: "Cambodian",
  },
  {
    slug: "myanmar",
    name: "Myanmar",
    shortName: "Myanmar",
    region: "apac",
    locales: ["en_MM"],
    hubs: ["Yangon", "Mandalay"],
    currencyHint: "MMK",
  },
  {
    slug: "brunei",
    name: "Brunei",
    shortName: "Brunei",
    region: "apac",
    locales: ["en_BN"],
    hubs: ["Bandar Seri Begawan"],
    currencyHint: "BND",
  },
  {
    slug: "laos",
    name: "Laos",
    shortName: "Laos",
    region: "apac",
    locales: ["en_LA"],
    hubs: ["Vientiane"],
    currencyHint: "LAK",
  },
  {
    slug: "mongolia",
    name: "Mongolia",
    shortName: "Mongolia",
    region: "apac",
    locales: ["en_MN"],
    hubs: ["Ulaanbaatar"],
    currencyHint: "MNT",
    adjective: "Mongolian",
  },
  {
    slug: "papua-new-guinea",
    name: "Papua New Guinea",
    shortName: "PNG",
    region: "apac",
    locales: ["en_PG"],
    hubs: ["Port Moresby"],
    currencyHint: "PGK",
  },
  {
    slug: "fiji",
    name: "Fiji",
    shortName: "Fiji",
    region: "apac",
    locales: ["en_FJ"],
    hubs: ["Suva", "Nadi"],
    currencyHint: "FJD",
  },
  {
    slug: "bangladesh",
    name: "Bangladesh",
    shortName: "Bangladesh",
    region: "apac",
    locales: ["en_BD"],
    hubs: ["Dhaka", "Chittagong"],
    currencyHint: "BDT",
    adjective: "Bangladeshi",
  },
  {
    slug: "sri-lanka",
    name: "Sri Lanka",
    shortName: "Sri Lanka",
    region: "apac",
    locales: ["en_LK"],
    hubs: ["Colombo", "Kandy"],
    currencyHint: "LKR",
  },
  {
    slug: "nepal",
    name: "Nepal",
    shortName: "Nepal",
    region: "apac",
    locales: ["en_NP"],
    hubs: ["Kathmandu"],
    currencyHint: "NPR",
    adjective: "Nepali",
  },
  {
    slug: "maldives",
    name: "Maldives",
    shortName: "Maldives",
    region: "apac",
    locales: ["en_MV"],
    hubs: ["Malé", "resort islands"],
    currencyHint: "USD",
  },
  {
    slug: "pakistan",
    name: "Pakistan",
    shortName: "Pakistan",
    region: "apac",
    locales: ["en_PK"],
    hubs: ["Karachi", "Lahore", "Islamabad"],
    currencyHint: "PKR",
    adjective: "Pakistani",
  },

  // --- EMEA ---
  {
    slug: "united-arab-emirates",
    name: "United Arab Emirates",
    shortName: "UAE",
    region: "emea",
    locales: ["en_AE", "ar_AE"],
    hubs: ["Dubai", "Abu Dhabi", "Sharjah"],
    currencyHint: "AED",
  },
  {
    slug: "saudi-arabia",
    name: "Saudi Arabia",
    shortName: "Saudi Arabia",
    region: "emea",
    locales: ["en_SA", "ar_SA"],
    hubs: ["Riyadh", "Jeddah", "Dammam", "NEOM"],
    currencyHint: "SAR",
    adjective: "Saudi",
  },
  {
    slug: "qatar",
    name: "Qatar",
    shortName: "Qatar",
    region: "emea",
    locales: ["en_QA", "ar_QA"],
    hubs: ["Doha", "Lusail"],
    currencyHint: "QAR",
    adjective: "Qatari",
  },
  {
    slug: "kuwait",
    name: "Kuwait",
    shortName: "Kuwait",
    region: "emea",
    locales: ["en_KW", "ar_KW"],
    hubs: ["Kuwait City"],
    currencyHint: "KWD",
  },
  {
    slug: "bahrain",
    name: "Bahrain",
    shortName: "Bahrain",
    region: "emea",
    locales: ["en_BH", "ar_BH"],
    hubs: ["Manama"],
    currencyHint: "BHD",
  },
  {
    slug: "oman",
    name: "Oman",
    shortName: "Oman",
    region: "emea",
    locales: ["en_OM", "ar_OM"],
    hubs: ["Muscat", "Sohar"],
    currencyHint: "OMR",
    adjective: "Omani",
  },
  {
    slug: "united-kingdom",
    name: "United Kingdom",
    shortName: "UK",
    region: "emea",
    locales: ["en_GB"],
    hubs: ["London", "Manchester", "Birmingham", "Glasgow"],
    currencyHint: "GBP",
    adjective: "British",
  },
  {
    slug: "ireland",
    name: "Ireland",
    shortName: "Ireland",
    region: "emea",
    locales: ["en_IE"],
    hubs: ["Dublin", "Cork"],
    currencyHint: "EUR",
    adjective: "Irish",
  },
  {
    slug: "germany",
    name: "Germany",
    shortName: "Germany",
    region: "emea",
    locales: ["en_DE", "de_DE"],
    hubs: ["Berlin", "Munich", "Frankfurt", "Hamburg"],
    currencyHint: "EUR",
    adjective: "German",
  },
  {
    slug: "france",
    name: "France",
    shortName: "France",
    region: "emea",
    locales: ["en_FR", "fr_FR"],
    hubs: ["Paris", "Lyon", "Marseille"],
    currencyHint: "EUR",
    adjective: "French",
  },
  {
    slug: "netherlands",
    name: "Netherlands",
    shortName: "Netherlands",
    region: "emea",
    locales: ["en_NL", "nl_NL"],
    hubs: ["Amsterdam", "Rotterdam", "Eindhoven"],
    currencyHint: "EUR",
    adjective: "Dutch",
  },
  {
    slug: "belgium",
    name: "Belgium",
    shortName: "Belgium",
    region: "emea",
    locales: ["en_BE", "nl_BE", "fr_BE"],
    hubs: ["Brussels", "Antwerp"],
    currencyHint: "EUR",
    adjective: "Belgian",
  },
  {
    slug: "spain",
    name: "Spain",
    shortName: "Spain",
    region: "emea",
    locales: ["en_ES", "es_ES"],
    hubs: ["Madrid", "Barcelona", "Valencia"],
    currencyHint: "EUR",
    adjective: "Spanish",
  },
  {
    slug: "italy",
    name: "Italy",
    shortName: "Italy",
    region: "emea",
    locales: ["en_IT", "it_IT"],
    hubs: ["Milan", "Rome", "Turin"],
    currencyHint: "EUR",
    adjective: "Italian",
  },
  {
    slug: "portugal",
    name: "Portugal",
    shortName: "Portugal",
    region: "emea",
    locales: ["en_PT", "pt_PT"],
    hubs: ["Lisbon", "Porto"],
    currencyHint: "EUR",
    adjective: "Portuguese",
  },
  {
    slug: "switzerland",
    name: "Switzerland",
    shortName: "Switzerland",
    region: "emea",
    locales: ["en_CH", "de_CH", "fr_CH"],
    hubs: ["Zurich", "Geneva", "Basel"],
    currencyHint: "CHF",
    adjective: "Swiss",
  },
  {
    slug: "austria",
    name: "Austria",
    shortName: "Austria",
    region: "emea",
    locales: ["en_AT", "de_AT"],
    hubs: ["Vienna", "Graz"],
    currencyHint: "EUR",
    adjective: "Austrian",
  },
  {
    slug: "sweden",
    name: "Sweden",
    shortName: "Sweden",
    region: "emea",
    locales: ["en_SE", "sv_SE"],
    hubs: ["Stockholm", "Gothenburg"],
    currencyHint: "SEK",
    adjective: "Swedish",
  },
  {
    slug: "norway",
    name: "Norway",
    shortName: "Norway",
    region: "emea",
    locales: ["en_NO", "nb_NO"],
    hubs: ["Oslo", "Bergen"],
    currencyHint: "NOK",
    adjective: "Norwegian",
  },
  {
    slug: "denmark",
    name: "Denmark",
    shortName: "Denmark",
    region: "emea",
    locales: ["en_DK", "da_DK"],
    hubs: ["Copenhagen", "Aarhus"],
    currencyHint: "DKK",
    adjective: "Danish",
  },
  {
    slug: "finland",
    name: "Finland",
    shortName: "Finland",
    region: "emea",
    locales: ["en_FI", "fi_FI"],
    hubs: ["Helsinki", "Tampere"],
    currencyHint: "EUR",
    adjective: "Finnish",
  },
  {
    slug: "poland",
    name: "Poland",
    shortName: "Poland",
    region: "emea",
    locales: ["en_PL", "pl_PL"],
    hubs: ["Warsaw", "Kraków", "Wrocław"],
    currencyHint: "PLN",
    adjective: "Polish",
  },
  {
    slug: "czech-republic",
    name: "Czech Republic",
    shortName: "Czechia",
    region: "emea",
    locales: ["en_CZ", "cs_CZ"],
    hubs: ["Prague", "Brno"],
    currencyHint: "CZK",
    adjective: "Czech",
  },
  {
    slug: "romania",
    name: "Romania",
    shortName: "Romania",
    region: "emea",
    locales: ["en_RO", "ro_RO"],
    hubs: ["Bucharest", "Cluj-Napoca"],
    currencyHint: "RON",
    adjective: "Romanian",
  },
  {
    slug: "greece",
    name: "Greece",
    shortName: "Greece",
    region: "emea",
    locales: ["en_GR", "el_GR"],
    hubs: ["Athens", "Thessaloniki"],
    currencyHint: "EUR",
    adjective: "Greek",
  },
  {
    slug: "turkey",
    name: "Türkiye",
    shortName: "Türkiye",
    region: "emea",
    locales: ["en_TR", "tr_TR"],
    hubs: ["Istanbul", "Ankara", "Izmir"],
    currencyHint: "TRY",
    adjective: "Turkish",
  },
  {
    slug: "israel",
    name: "Israel",
    shortName: "Israel",
    region: "emea",
    locales: ["en_IL", "he_IL"],
    hubs: ["Tel Aviv", "Jerusalem", "Haifa"],
    currencyHint: "ILS",
    adjective: "Israeli",
  },
  {
    slug: "egypt",
    name: "Egypt",
    shortName: "Egypt",
    region: "emea",
    locales: ["en_EG", "ar_EG"],
    hubs: ["Cairo", "Alexandria", "New Administrative Capital"],
    currencyHint: "EGP",
    adjective: "Egyptian",
  },
  {
    slug: "south-africa",
    name: "South Africa",
    shortName: "South Africa",
    region: "emea",
    locales: ["en_ZA"],
    hubs: ["Johannesburg", "Cape Town", "Durban", "Pretoria"],
    currencyHint: "ZAR",
    adjective: "South African",
  },
  {
    slug: "nigeria",
    name: "Nigeria",
    shortName: "Nigeria",
    region: "emea",
    locales: ["en_NG"],
    hubs: ["Lagos", "Abuja", "Port Harcourt"],
    currencyHint: "NGN",
    adjective: "Nigerian",
  },
  {
    slug: "kenya",
    name: "Kenya",
    shortName: "Kenya",
    region: "emea",
    locales: ["en_KE"],
    hubs: ["Nairobi", "Mombasa"],
    currencyHint: "KES",
    adjective: "Kenyan",
  },
  {
    slug: "ghana",
    name: "Ghana",
    shortName: "Ghana",
    region: "emea",
    locales: ["en_GH"],
    hubs: ["Accra", "Tema"],
    currencyHint: "GHS",
    adjective: "Ghanaian",
  },
  {
    slug: "morocco",
    name: "Morocco",
    shortName: "Morocco",
    region: "emea",
    locales: ["en_MA", "fr_MA", "ar_MA"],
    hubs: ["Casablanca", "Rabat", "Tangier"],
    currencyHint: "MAD",
    adjective: "Moroccan",
  },

  // --- US / North America commercial markets ---
  {
    slug: "united-states",
    name: "United States",
    shortName: "USA",
    region: "us",
    locales: ["en_US"],
    hubs: ["New York", "Los Angeles", "Chicago", "Houston", "Dallas", "Atlanta", "Phoenix", "Seattle"],
    currencyHint: "USD",
    adjective: "US",
  },
  {
    slug: "canada",
    name: "Canada",
    shortName: "Canada",
    region: "us",
    locales: ["en_CA", "fr_CA"],
    hubs: ["Toronto", "Vancouver", "Montreal", "Calgary"],
    currencyHint: "CAD",
    adjective: "Canadian",
  },
  {
    slug: "usa-california",
    name: "California, USA",
    shortName: "California",
    region: "us",
    locales: ["en_US"],
    hubs: ["Los Angeles", "San Francisco Bay Area", "San Diego", "Sacramento"],
    currencyHint: "USD",
  },
  {
    slug: "usa-texas",
    name: "Texas, USA",
    shortName: "Texas",
    region: "us",
    locales: ["en_US"],
    hubs: ["Houston", "Dallas–Fort Worth", "Austin", "San Antonio"],
    currencyHint: "USD",
  },
  {
    slug: "usa-new-york",
    name: "New York, USA",
    shortName: "New York",
    region: "us",
    locales: ["en_US"],
    hubs: ["New York City", "Buffalo", "Albany"],
    currencyHint: "USD",
  },
  {
    slug: "usa-florida",
    name: "Florida, USA",
    shortName: "Florida",
    region: "us",
    locales: ["en_US"],
    hubs: ["Miami", "Orlando", "Tampa", "Jacksonville"],
    currencyHint: "USD",
  },
  {
    slug: "usa-illinois",
    name: "Illinois, USA",
    shortName: "Illinois",
    region: "us",
    locales: ["en_US"],
    hubs: ["Chicago", "Naperville"],
    currencyHint: "USD",
  },
  {
    slug: "usa-georgia",
    name: "Georgia, USA",
    shortName: "Georgia",
    region: "us",
    locales: ["en_US"],
    hubs: ["Atlanta", "Savannah"],
    currencyHint: "USD",
  },
  {
    slug: "usa-arizona",
    name: "Arizona, USA",
    shortName: "Arizona",
    region: "us",
    locales: ["en_US"],
    hubs: ["Phoenix", "Tucson"],
    currencyHint: "USD",
  },
  {
    slug: "usa-washington",
    name: "Washington, USA",
    shortName: "Washington",
    region: "us",
    locales: ["en_US"],
    hubs: ["Seattle", "Bellevue", "Tacoma"],
    currencyHint: "USD",
  },
];

export function getSeoCountry(slug: string) {
  return SEO_COUNTRIES.find((c) => c.slug === slug);
}

export function countriesByRegion(region: SeoMacroRegion) {
  return SEO_COUNTRIES.filter((c) => c.region === region);
}

export function countryKeywords(country: SeoCountry): string[] {
  const place = country.shortName;
  const full = country.name;
  const keys = new Set<string>([
    `guard tour system ${place}`,
    `QR checkpoint patrol ${place}`,
    `security guard patrolling app ${place}`,
    `face biometric attendance ${place}`,
    `face recognition attendance ${place}`,
    `visitor management system ${place}`,
    `digital visitor pass ${place}`,
    `ANPR boom barrier ${place}`,
    `vehicle entry exit software ${place}`,
    `security operations software ${place}`,
    `CCTV AI surveillance ${place}`,
    `CCTV SOS alerts ${place}`,
    `CCTV people counting ${place}`,
    `CCTV fight detection ${place}`,
    `CCTV fall detection ${place}`,
    `CCTV vehicle counting ${place}`,
    `CCTV vehicle overspeed ${place}`,
    `CCTV ANPR plate extract ${place}`,
    `restaurant table monitoring AI ${place}`,
    `SmartPatrol ${place}`,
  ]);
  if (full !== place) {
    keys.add(`guard tour system ${full}`);
    keys.add(`visitor management system ${full}`);
    keys.add(`ANPR software ${full}`);
  }
  for (const hub of country.hubs.slice(0, 3)) {
    keys.add(`guard tour system ${hub}`);
    keys.add(`visitor management ${hub}`);
  }
  return [...keys];
}

export function allCountryKeywords(): string[] {
  return Array.from(
    new Set(SEO_COUNTRIES.flatMap((c) => countryKeywords(c))),
  );
}

export function countryPageTitle(country: SeoCountry) {
  return `Security operations software in ${country.name} | SmartPatrol`;
}

export function countryPageDescription(country: SeoCountry) {
  const hubs = country.hubs.slice(0, 3).join(", ");
  return `${site.product} for ${country.name}: face biometric attendance, QR checkpoint patrol, visitor passes, ANPR boom-barrier vehicle control and CCTV AI surveillance SOS campaigns for sites in ${hubs} and nationwide.`;
}

export function countrySections(country: SeoCountry) {
  const hubs = country.hubs.join(", ");
  const primary = country.hubs[0] || country.name;
  const secondary = country.hubs[1] || primary;
  return [
    {
      heading: `Security operations buyers in ${country.name}`,
      body: [
        `Agencies and facility teams across ${hubs} still lose time to paper patrol books, shared attendance tablets and clipboard visitor logs.`,
        `${site.product} by ${site.company} digitizes face attendance, QR guard tours, visitor passes and ANPR vehicle gates for ${country.name} — with Ticket Complaints Tracking included on every package.`,
      ],
    },
    {
      heading: `Attendance, patrol and gate modules for ${primary}`,
      body: [
        `Face biometric attendance with geofence checks for ${country.shortName} crews moving between ${primary} and ${secondary}.`,
        `QR checkpoint guard tour with time and location proof for night-shift rounds in ${primary}.`,
        `QR visitor pass management for lobbies, compounds and campuses in ${country.hubs.slice(0, 3).join(", ")}.`,
        `CCTV / mobile ANPR with boom barrier open/close, overstay alerts and blacklist / whitelist SOS on ${country.shortName} gates.`,
      ],
    },
    {
      heading: `CCTV AI surveillance and SOS alerts in ${country.shortName}`,
      body: [
        `People shouting, fighting or falling detection with SOS alerts for cameras covering ${primary}.`,
        `People count, gender count and age segregation with occupancy SOS alerts for busy ${secondary} sites.`,
        `Vehicle count, overspeed detection and ANPR plate extract with gate SOS alerts across ${country.name}.`,
        `Restaurant table cleanliness and waiter-response monitoring with service SOS alerts for hospitality sites in ${country.hubs.slice(0, 2).join(" and ")}.`,
      ],
    },
    {
      heading: `Why ${country.shortName} teams evaluate SmartPatrol`,
      body: [
        `Published monthly and annual prices in ${country.currencyHint} for ${country.name}, with the last 2 months free on annual billing, Android Guards workflows for field connectivity, and regional demos mapped to ${primary} SOPs.`,
        `Start with one module on a pilot site in ${primary}, then expand to Workforce Duo, Gate Duo or Site Ops Suite across ${hubs}.`,
      ],
    },
  ];
}

export function countryFaqs(country: SeoCountry) {
  const primary = country.hubs[0] || country.name;
  const hubs = country.hubs.slice(0, 3).join(", ");
  return [
    {
      q: `Does SmartPatrol support deployments in ${country.name}?`,
      a: `Yes. ${site.company} deploys ${site.product} in ${country.name}, starting with sites in ${hubs}. Book a demo to map geofences, checkpoints, visitor flows, ANPR lanes or CCTV AI surveillance for those locations.`,
    },
    {
      q: `Which modules do ${country.shortName} buyers start with?`,
      a: `Most ${country.shortName} teams start with QR Checkpoint or Face Attendance on a ${primary} pilot, then add Visitor and ANPR Vehicle when gates need digital passes and boom control.`,
    },
    {
      q: `How is ${country.shortName} pricing shown?`,
      a:
        country.slug === "india"
          ? "Packages for India are published in INR. Domestic checkout adds 18% GST, and Razorpay collects INR. Annual billing charges 10 months, so the last 2 months are free."
          : `Packages for ${country.name} are published in ${country.currencyHint}, with monthly billing and annual billing at 10 times the monthly price so the last 2 months are free. Online payment is collected in INR by Razorpay.`,
    },
  ];
}

export function regionLabel(region: SeoMacroRegion) {
  switch (region) {
    case "india":
      return "India";
    case "apac":
      return "APAC";
    case "emea":
      return "EMEA";
    case "us":
      return "US & North America";
  }
}

/** Stable day rotation across every country in the catalog. */
export function countryForDayIndex(dayIndex: number): SeoCountry {
  return SEO_COUNTRIES[dayIndex % SEO_COUNTRIES.length]!;
}

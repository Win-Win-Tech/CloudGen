/**
 * CloudGen SmartPatrol solution catalog + commercial packages.
 * INR rate card (source of truth from commercial sheet):
 * Attendance/Checkpoint ₹2,500/mo (25-unit slab) ·
 * QR Visitor Pass (Mobile App) ₹3,000/mo per site upto 25 users ·
 * ANPR Vehicle ₹3,000/mo per site per CCTV camera · Annual = 10× monthly (2 months free).
 * Bundles discount vs à-la-carte. USD and other currencies are derived for display.
 * Checkout supports:
 * - USD + LUT (0% GST) for export
 * - INR + 18% GST for domestic India
 * Razorpay always collects INR ([+ GST if domestic]).
 */

export type SolutionPlatform =
  | "Mobile App"
  | "Web App"
  | "CCTV"
  | "CCTV / Mobile App"
  | "Custom";

export type Solution = {
  id: string;
  name: string;
  platform: SolutionPlatform;
  summary: string;
  category: "workforce" | "security" | "cctv" | "operations" | "custom";
  href?: string;
};

export const SOLUTIONS: Solution[] = [
  {
    id: "face-attendance",
    name: "Face Biometric Attendance System",
    platform: "Mobile App",
    summary: "Track attendance with facial recognition and liveness checks.",
    category: "workforce",
  },
  {
    id: "qr-patrolling",
    name: "QR Code Checkpoint Scan Patrolling System",
    platform: "Mobile App",
    summary: "Digitally track patrol checkpoints with time and location proof.",
    category: "security",
  },
  {
    id: "visitor-management",
    name: "Visitor Management System",
    platform: "Mobile App",
    summary: "Manage visitors easily and securely with digital passes.",
    category: "security",
  },
  {
    id: "vehicle-management",
    name: "Vehicle Management System (ANPR + Boom Barrier)",
    platform: "CCTV / Mobile App",
    summary:
      "CCTV or mobile ANPR, relay boom open/close, check-in/out & overstay, blacklist/whitelist SOS.",
    category: "security",
  },
  {
    id: "command-centre",
    name: "Incident management",
    platform: "Mobile App",
    summary:
      "Report site incidents and complaints, then track each ticket until it is closed.",
    category: "operations",
    href: "/app",
  },
  {
    id: "hospital-management",
    name: "Hospital Management System",
    platform: "Web App",
    summary: "Efficient hospital operations across wards and departments.",
    category: "operations",
  },
  {
    id: "doctor-appointment",
    name: "AI Chatbot Doctor Appointment Booking",
    platform: "Mobile App",
    summary: "Book doctor appointments through an AI chatbot with availability sync.",
    category: "operations",
  },
  {
    id: "pharmacy-billing",
    name: "Pharmacy Billing System",
    platform: "Web App",
    summary: "Fast and accurate pharmacy billing and stock workflows.",
    category: "operations",
  },
  {
    id: "web-dev",
    name: "Web App Development",
    platform: "Custom",
    summary: "Custom web applications tailored to your business.",
    category: "custom",
  },
  {
    id: "mobile-dev",
    name: "Mobile App Development",
    platform: "Custom",
    summary: "Powerful mobile apps for every operational need.",
    category: "custom",
  },
  {
    id: "website-dev",
    name: "Website Development",
    platform: "Custom",
    summary: "Modern and responsive websites for your brand.",
    category: "custom",
  },
  {
    id: "cctv-people-incident-sos",
    name: "CCTV AI: People Shouting, Fighting or Falling — SOS Alerts",
    platform: "CCTV",
    summary:
      "Detect shouting, fighting or a person falling, then trigger SOS alerts for the security team.",
    category: "cctv",
    href: "/campaigns/cctv-ai/people-incident-sos",
  },
  {
    id: "cctv-people-demographics-sos",
    name: "CCTV AI: People Count, Gender Count and Age Segregation — SOS Alerts",
    platform: "CCTV",
    summary:
      "Count people by gender and age band, then trigger SOS alerts when a site rule is crossed.",
    category: "cctv",
    href: "/campaigns/cctv-ai/people-demographics-sos",
  },
  {
    id: "cctv-vehicle-overspeed-sos",
    name: "CCTV AI: Vehicle Count and Overspeed — SOS Alerts",
    platform: "CCTV",
    summary:
      "Count vehicles, detect overspeed, and trigger SOS alerts when a vehicle exceeds the site limit.",
    category: "cctv",
    href: "/campaigns/cctv-ai/vehicle-overspeed-sos",
  },
  {
    id: "cctv-anpr-extract-sos",
    name: "CCTV AI: Vehicle Number Plate Extract (ANPR) — SOS Alerts",
    platform: "CCTV",
    summary:
      "Extract vehicle number plates and trigger SOS alerts for blacklist, unknown or exception plates.",
    category: "cctv",
    href: "/campaigns/cctv-ai/anpr-extract-sos",
  },
  {
    id: "cctv-vehicle-count-sos",
    name: "CCTV AI: Vehicle Count — SOS Alerts",
    platform: "CCTV",
    summary:
      "Count vehicles at gates, yards and parking, then trigger SOS alerts when volume or timing crosses the site rule.",
    category: "cctv",
    href: "/campaigns/cctv-ai/vehicle-count-sos",
  },
  {
    id: "cctv-table-cleanliness-sos",
    name: "CCTV AI: Restaurant Table Not Clean — SOS Alerts",
    platform: "CCTV",
    summary:
      "Detect a restaurant table that is not clean and trigger SOS alerts so service can recover.",
    category: "cctv",
    href: "/campaigns/cctv-ai/table-cleanliness-sos",
  },
  {
    id: "cctv-waiter-response-sos",
    name: "CCTV AI: Guest Waiting and Waiter Not Arrived — SOS Alerts",
    platform: "CCTV",
    summary:
      "Detect a guest waiting a long time without a waiter, then trigger SOS alerts for the floor team.",
    category: "cctv",
    href: "/campaigns/cctv-ai/waiter-response-sos",
  },
  {
    id: "cctv-attendance",
    name: "CCTV Attendance System",
    platform: "CCTV",
    summary: "Automated attendance via existing CCTV cameras.",
    category: "cctv",
  },
  {
    id: "people-counting",
    name: "CCTV People Counting",
    platform: "CCTV",
    summary: "Count people accurately for capacity and footfall insights.",
    category: "cctv",
  },
  {
    id: "anpr",
    name: "CCTV ANPR → Plate Match → Barrier Open",
    platform: "CCTV",
    summary:
      "Read plates at the lane, match registered vehicles, drive boom barriers via relay, and raise blacklist/whitelist SOS.",
    category: "cctv",
  },
  {
    id: "ocr",
    name: "CCTV / Mobile OCR for ID Cards",
    platform: "CCTV / Mobile App",
    summary:
      "Extract ID number, name, phone number and address from ID cards automatically.",
    category: "cctv",
  },
];

/** Customer-facing solution order used on home and catalog pages. */
export const CORE_SOLUTION_LINKS = [
  { label: "Attendance", href: "/solutions/face-biometric-attendance" },
  { label: "QR code checkpoint scan", href: "/solutions/qr-checkpoint-guard-tour" },
  { label: "Visitor management", href: "/solutions/visitor-management-system" },
  { label: "Vehicle management", href: "/solutions/vehicle-management-system" },
  { label: "Incident management", href: "/app" },
] as const;

/** Included on every commercial package. */
export const COMMON_SOLUTION_IDS = ["command-centre"] as const;

export type SolutionPackageId =
  | "face"
  | "qr-patrol"
  | "visitor"
  | "vehicle"
  | "workforce-duo"
  | "gate-duo"
  | "site-ops"
  | "vision-ai"
  | "industry"
  | "custom";

export type SolutionPackage = {
  id: SolutionPackageId;
  name: string;
  blurb: string;
  popular?: boolean;
  /** True = sales quote only (no online checkout price). */
  quoteOnly?: boolean;
  /** Capacity / commercial unit from rate card. */
  unitLimit: string;
  /** INR list price per month (commercial sheet source of truth). */
  inrMonthly: number | null;
  /** INR billed for one year — always 10× monthly (2 months free). */
  inrAnnual: number | null;
  /** One-time setup / onboarding in INR. */
  inrSetup: number | null;
  /** USD display price for the US competitive list. */
  usdMonthly: number | null;
  /** USD billed for one year — 10× the US monthly price. */
  usdAnnual: number | null;
  /** One-time setup / onboarding in USD for the US list. */
  usdSetup: number | null;
  solutionIds: string[];
  highlights: string[];
  bestFor: string;
};

/** Annual bill = 10 months of monthly price (2 months free). */
export const ANNUAL_MONTHS_CHARGED = 10;

export function annualFromMonthly(monthly: number) {
  return monthly * ANNUAL_MONTHS_CHARGED;
}

/** Convert published INR package totals to USD for LUT / multi-currency display. */
export const USD_TO_INR = Number(process.env.NEXT_PUBLIC_USD_TO_INR || 92.9699);

export function inrToUsd(inr: number) {
  return Math.max(1, Math.round(inr / USD_TO_INR));
}

export function usdToInr(usd: number) {
  return Math.round(usd * USD_TO_INR);
}

/** US competitive monthly and setup list for paid packages. Annual is 10× monthly. */
const US_LIST: Record<string, { monthly: number; setup: number }> = {
  face: { monthly: 57, setup: 29 },
  "qr-patrol": { monthly: 249, setup: 29 },
  visitor: { monthly: 359, setup: 39 },
  vehicle: { monthly: 43, setup: 39 },
  "workforce-duo": { monthly: 279, setup: 49 },
  "gate-duo": { monthly: 355, setup: 59 },
  "site-ops": { monthly: 629, setup: 89 },
};

function pricedPackage(opts: {
  id: SolutionPackageId;
  name: string;
  blurb: string;
  popular?: boolean;
  unitLimit: string;
  inrMonthly: number;
  inrSetup: number;
  solutionIds: string[];
  highlights: string[];
  bestFor: string;
}): SolutionPackage {
  const inrAnnual = annualFromMonthly(opts.inrMonthly);
  const us = US_LIST[opts.id];
  return {
    ...opts,
    quoteOnly: false,
    inrMonthly: opts.inrMonthly,
    inrAnnual,
    inrSetup: opts.inrSetup,
    usdMonthly: us?.monthly ?? inrToUsd(opts.inrMonthly),
    usdAnnual: us ? annualFromMonthly(us.monthly) : inrToUsd(inrAnnual),
    usdSetup: us?.setup ?? inrToUsd(opts.inrSetup),
  };
}

/**
 * Commercial sheet packages (INR):
 * Attendance/Checkpoint ₹2,500/mo · Visitor/Vehicle ₹3,000/mo per site.
 * Annual = 10× monthly only. Combos undercut à-la-carte. CCTV / Industry / Custom = quote.
 */
export const SOLUTION_PACKAGES: SolutionPackage[] = [
  pricedPackage({
    id: "face",
    name: "Smart Patrol Attendance",
    blurb: "Face biometric attendance only — for sites that only need workforce punch.",
    unitLimit: "Upto 25 users",
    inrMonthly: 2500,
    inrSetup: 1500,
    solutionIds: ["face-attendance", ...COMMON_SOLUTION_IDS],
    highlights: [
      "Face biometric attendance",
      "₹2,500/mo upto 25 users",
      "Ticket Complaints Tracking System",
      "Mobile app access",
    ],
    bestFor: "Customers who only need face biometric",
  }),
  pricedPackage({
    id: "qr-patrol",
    name: "Smart Patrol Checkpoint",
    blurb: "QR checkpoint scan patrolling only — proof of presence on routes.",
    unitLimit: "Upto 25 codes",
    inrMonthly: 2500,
    inrSetup: 1500,
    solutionIds: ["qr-patrolling", ...COMMON_SOLUTION_IDS],
    highlights: [
      "QR code checkpoint scan",
      "₹2,500/mo upto 25 codes",
      "Ticket Complaints Tracking System",
      "Time & location proof",
    ],
    bestFor: "Customers who only need QR scan",
  }),
  pricedPackage({
    id: "visitor",
    name: "Smart Patrol QR Visitor Pass (Mobile App)",
    blurb: "QR visitor pass management only — digital check-in for a single site.",
    unitLimit: "Per site upto 25 users",
    inrMonthly: 3000,
    inrSetup: 2000,
    solutionIds: ["visitor-management", ...COMMON_SOLUTION_IDS],
    highlights: [
      "QR visitor pass (mobile app)",
      "₹3,000/mo per site upto 25 users",
      "Ticket Complaints Tracking System",
      "Digital passes",
    ],
    bestFor: "Customers who only need QR visitor pass management",
  }),
  pricedPackage({
    id: "vehicle",
    name: "Smart Patrol ANPR Vehicle (CCTV/Mobile App)",
    blurb:
      "CCTV ANPR → plate match → barrier open — check-in/out, overstay and SOS lists.",
    unitLimit: "Per site per CCTV camera",
    inrMonthly: 3000,
    inrSetup: 2000,
    solutionIds: ["vehicle-management", ...COMMON_SOLUTION_IDS],
    highlights: [
      "CCTV ANPR → plate match → barrier open",
      "₹3,000/mo per site per CCTV camera",
      "Relay + boom barrier auto open / close",
      "Blacklist & whitelist SOS alerts",
    ],
    bestFor: "Sites that need plate-based vehicle gate control",
  }),
  pricedPackage({
    id: "workforce-duo",
    name: "Smart Patrol Workforce Duo",
    blurb: "Face biometric + QR patrol together — save vs buying both alone.",
    unitLimit: "Upto 25 users · upto 25 codes",
    inrMonthly: 4500,
    inrSetup: 2500,
    solutionIds: ["face-attendance", "qr-patrolling", ...COMMON_SOLUTION_IDS],
    highlights: [
      "Face biometric + QR patrol",
      "List ₹5,000/mo → ₹4,500/mo",
      "Ticket Complaints Tracking System",
      "Ideal attendance + checkpoint stack",
    ],
    bestFor: "Customers who need face biometric and QR scan",
  }),
  pricedPackage({
    id: "gate-duo",
    name: "Smart Patrol Gate Duo",
    blurb:
      "QR visitor pass + CCTV ANPR → plate match → barrier open — one gate desk.",
    unitLimit: "Per site upto 25 users · per CCTV camera",
    inrMonthly: 5300,
    inrSetup: 3000,
    solutionIds: ["visitor-management", "vehicle-management", ...COMMON_SOLUTION_IDS],
    highlights: [
      "QR Visitor Pass + plate match → barrier open",
      "List ₹6,000/mo → ₹5,300/mo",
      "Ticket Complaints Tracking System",
      "Single-site gate operations",
    ],
    bestFor: "Customers who need visitor and vehicle together",
  }),
  pricedPackage({
    id: "site-ops",
    name: "Smart Patrol Site Ops Suite",
    blurb: "Full site stack — face, QR, visitor and vehicle ANPR in one competitive bundle.",
    popular: true,
    unitLimit: "Upto 25 users · upto 25 codes · per site gate",
    inrMonthly: 8500,
    inrSetup: 5000,
    solutionIds: [
      "face-attendance",
      "qr-patrolling",
      "visitor-management",
      "vehicle-management",
      ...COMMON_SOLUTION_IDS,
    ],
    highlights: [
      "Face + QR + QR Visitor Pass + Vehicle",
      "List ₹11,000/mo → ₹8,500/mo",
      "Ticket Complaints Tracking System",
      "Best value full site operations",
    ],
    bestFor: "Customers who need the complete site operations stack",
  }),
  {
    id: "vision-ai",
    name: "Smart Patrol Vision AI",
    blurb:
      "CCTV attendance, people counting, ANPR, ID OCR and CCTV AI surveillance SOS solutions — scoped per camera set.",
    quoteOnly: true,
    unitLimit: "Upto camera set · custom quote",
    inrMonthly: null,
    inrAnnual: null,
    inrSetup: null,
    usdMonthly: null,
    usdAnnual: null,
    usdSetup: null,
    solutionIds: [
      "cctv-attendance",
      "people-counting",
      "anpr",
      "ocr",
      "cctv-people-incident-sos",
      "cctv-people-demographics-sos",
      "cctv-vehicle-overspeed-sos",
      "cctv-anpr-extract-sos",
      "cctv-vehicle-count-sos",
      "cctv-table-cleanliness-sos",
      "cctv-waiter-response-sos",
      ...COMMON_SOLUTION_IDS,
    ],
    highlights: [
      "CCTV attendance & people counting",
      "ANPR + boom barrier / SOS (with Vehicle)",
      "ID card OCR",
      "CCTV AI surveillance SOS solutions",
      "Ticket Complaints Tracking System",
    ],
    bestFor: "Sites with camera infrastructure — request a quote",
  },
  {
    id: "industry",
    name: "Smart Patrol Industry Suite",
    blurb: "Hospital, pharmacy and AI doctor appointment booking — scoped per deployment.",
    quoteOnly: true,
    unitLimit: "Custom scope",
    inrMonthly: null,
    inrAnnual: null,
    inrSetup: null,
    usdMonthly: null,
    usdAnnual: null,
    usdSetup: null,
    solutionIds: [
      "hospital-management",
      "pharmacy-billing",
      "doctor-appointment",
      ...COMMON_SOLUTION_IDS,
    ],
    highlights: [
      "Hospital management",
      "Pharmacy billing",
      "AI Chatbot Doctor Appointment Booking",
      "Ticket Complaints Tracking System",
    ],
    bestFor: "Healthcare and vertical ops — request a quote",
  },
  {
    id: "custom",
    name: "Smart Patrol Custom Build",
    blurb: "Custom web, mobile and website builds tailored to your workflows.",
    quoteOnly: true,
    unitLimit: "Project quote",
    inrMonthly: null,
    inrAnnual: null,
    inrSetup: null,
    usdMonthly: null,
    usdAnnual: null,
    usdSetup: null,
    solutionIds: ["web-dev", "mobile-dev", "website-dev", ...COMMON_SOLUTION_IDS],
    highlights: [
      "Web app development",
      "Mobile app development",
      "Website development",
      "Ticket Complaints Tracking System",
    ],
    bestFor: "Bespoke digital delivery — request a quote",
  },
];

export const VALUE_PROPS = [
  {
    title: "Enhanced Security",
    body: "Biometrics, checkpoints, gate control and CCTV AI in one stack.",
  },
  {
    title: "Operational Efficiency",
    body: "Digitize attendance, visitors, ANPR vehicle gates and complaints without paper.",
  },
  {
    title: "Real-Time Insights",
    body: "Live activity, analytics and automated reporting for managers.",
  },
  {
    title: "Always-On Support",
    body: "Ticket Complaints Tracking System and CloudGen specialist coverage.",
  },
] as const;

export type PackageBilling = "monthly" | "annual";
/** Billing currency preference — drives tax mode (GST vs LUT). */
export type PackageCurrency = "INR" | "USD";
export type PackageTaxMode = "gst" | "lut";

export const PAID_PACKAGE_IDS = SOLUTION_PACKAGES.filter((p) => !p.quoteOnly).map(
  (p) => p.id,
) as SolutionPackageId[];

/**
 * INR rate card unit bases (pro-rata beyond these).
 * Attendance/Checkpoint: ₹2,500 for 25 units (online max 100).
 * QR Visitor Pass: ₹3,000 per site upto 25 users · ANPR Vehicle: ₹3,000 per site per CCTV camera.
 */
export const RATE_CARD = {
  faceUsersBase: 25,
  faceMonthlyInr: 2500,
  faceAnnualInr: annualFromMonthly(2500),
  qrCodesBase: 25,
  qrMonthlyInr: 2500,
  qrAnnualInr: annualFromMonthly(2500),
  visitorMonthlyInr: 3000,
  visitorAnnualInr: annualFromMonthly(3000),
  vehicleMonthlyInr: 3000,
  vehicleAnnualInr: annualFromMonthly(3000),
  usersMaxOnline: 100,
  codesMaxOnline: 100,
  sitesMaxOnline: 10,
} as const;

/** Online capacity range. Any whole count in this range is priced pro-rata. */
export const USER_COUNT = { min: RATE_CARD.faceUsersBase, max: RATE_CARD.usersMaxOnline } as const;
export const CODE_COUNT = { min: RATE_CARD.qrCodesBase, max: RATE_CARD.codesMaxOnline } as const;
export const SITE_COUNT = { min: 1, max: RATE_CARD.sitesMaxOnline } as const;

export function clampCount(value: number, min: number, max: number, fallback = min) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export type PackageQty = {
  users: number;
  codes: number;
  /** Visitor management site count. */
  visitorSites: number;
  /** Vehicle management site count. */
  vehicleSites: number;
};

export type PackageDimensions = {
  users: boolean;
  codes: boolean;
  visitorSites: boolean;
  vehicleSites: boolean;
};

export function packageDimensions(id: SolutionPackageId): PackageDimensions {
  switch (id) {
    case "face":
      return { users: true, codes: false, visitorSites: false, vehicleSites: false };
    case "qr-patrol":
      return { users: false, codes: true, visitorSites: false, vehicleSites: false };
    case "visitor":
      return { users: false, codes: false, visitorSites: true, vehicleSites: false };
    case "vehicle":
      return { users: false, codes: false, visitorSites: false, vehicleSites: true };
    case "workforce-duo":
      return { users: true, codes: true, visitorSites: false, vehicleSites: false };
    case "gate-duo":
      return { users: false, codes: false, visitorSites: true, vehicleSites: true };
    case "site-ops":
      return { users: true, codes: true, visitorSites: true, vehicleSites: true };
    default:
      return { users: false, codes: false, visitorSites: false, vehicleSites: false };
  }
}

export function defaultPackageQty(_id: SolutionPackageId): PackageQty {
  return {
    users: RATE_CARD.faceUsersBase,
    codes: RATE_CARD.qrCodesBase,
    visitorSites: 1,
    vehicleSites: 1,
  };
}

/** Bundle factor from published base price vs rate-card list at default qty. */
export function bundleFactor(packageId: SolutionPackageId, billing: PackageBilling) {
  const pkg = getPackage(packageId);
  if (pkg.quoteOnly || pkg.inrMonthly == null || pkg.inrAnnual == null) return 1;
  const dims = packageDimensions(packageId);
  const list = listPeriodInr(dims, defaultPackageQty(packageId), billing);
  if (list <= 0) return 1;
  const published = billing === "monthly" ? pkg.inrMonthly : pkg.inrAnnual;
  return published / list;
}

export function qtySummary(dims: PackageDimensions, qty: PackageQty) {
  const parts: string[] = [];
  if (dims.users) parts.push(`${qty.users} users`);
  if (dims.codes) parts.push(`${qty.codes} codes`);
  if (dims.visitorSites) {
    parts.push(
      `${qty.visitorSites} visitor site${qty.visitorSites === 1 ? "" : "s"}`,
    );
  }
  if (dims.vehicleSites) {
    parts.push(
      `${qty.vehicleSites} CCTV camera${qty.vehicleSites === 1 ? "" : "s"}`,
    );
  }
  return parts.join(" · ") || "Custom scope";
}

/** Normalize qty input; `sites` mirrors both modules when a split count is omitted. */
export function normalizePackageQty(
  dims: PackageDimensions,
  qtyInput?: Partial<PackageQty> & { sites?: number },
): PackageQty {
  const defaults = defaultPackageQty("face");
  const sharedSites =
    qtyInput?.sites != null ? Math.max(1, Math.round(qtyInput.sites)) : undefined;
  return {
    users: Math.max(1, Math.round(qtyInput?.users ?? defaults.users)),
    codes: Math.max(1, Math.round(qtyInput?.codes ?? defaults.codes)),
    visitorSites: Math.max(
      1,
      Math.round(
        qtyInput?.visitorSites ??
          (dims.visitorSites ? sharedSites : undefined) ??
          defaults.visitorSites,
      ),
    ),
    vehicleSites: Math.max(
      1,
      Math.round(
        qtyInput?.vehicleSites ??
          (dims.vehicleSites ? sharedSites : undefined) ??
          defaults.vehicleSites,
      ),
    ),
  };
}

export function getSolution(id: string) {
  const solution = SOLUTIONS.find((s) => s.id === id);
  if (!solution) throw new Error(`Unknown solution: ${id}`);
  return solution;
}

export function getPackage(id: SolutionPackageId) {
  const pkg = SOLUTION_PACKAGES.find((p) => p.id === id);
  if (!pkg) throw new Error(`Unknown package: ${id}`);
  return pkg;
}

export function solutionsForPackage(pkg: SolutionPackage) {
  return pkg.solutionIds.map(getSolution);
}

export function formatUSD(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

/** Domestic India GST on INR checkout. Export USD uses LUT (0%). */
export const GST_RATE = 0.18;
export const GST_PERCENT_LABEL = "18%";

export function applyGst(taxableInr: number) {
  const taxable = Math.max(0, Math.round(taxableInr));
  const gst = Math.round(taxable * GST_RATE);
  return {
    taxable,
    gst,
    total: taxable + gst,
  };
}

export function normalizePackageCurrency(value?: string | null): PackageCurrency {
  return value?.toUpperCase() === "INR" ? "INR" : "USD";
}

/** Pro-rata INR period total from sheet slabs (before bundle factor). */
function listPeriodInr(
  dims: PackageDimensions,
  qty: PackageQty,
  billing: PackageBilling,
) {
  let total = 0;
  if (dims.users) {
    const unit =
      billing === "monthly"
        ? RATE_CARD.faceMonthlyInr / RATE_CARD.faceUsersBase
        : RATE_CARD.faceAnnualInr / RATE_CARD.faceUsersBase;
    total += qty.users * unit;
  }
  if (dims.codes) {
    const unit =
      billing === "monthly"
        ? RATE_CARD.qrMonthlyInr / RATE_CARD.qrCodesBase
        : RATE_CARD.qrAnnualInr / RATE_CARD.qrCodesBase;
    total += qty.codes * unit;
  }
  if (dims.visitorSites) {
    total +=
      qty.visitorSites *
      (billing === "monthly" ? RATE_CARD.visitorMonthlyInr : RATE_CARD.visitorAnnualInr);
  }
  if (dims.vehicleSites) {
    total +=
      qty.vehicleSites *
      (billing === "monthly" ? RATE_CARD.vehicleMonthlyInr : RATE_CARD.vehicleAnnualInr);
  }
  return total;
}

/**
 * Pro-rata quote from INR rate card + published bundle factor.
 * Beyond online max users/codes/sites → needsQuote.
 * currency=USD → LUT (0% GST); currency=INR → domestic 18% GST on Razorpay INR.
 */
export function quotePackage(
  packageId: SolutionPackageId,
  billing: PackageBilling,
  qtyInput?: Partial<PackageQty> & { sites?: number },
  currency: PackageCurrency = "INR",
) {
  const pkg = getPackage(packageId);
  const dims = packageDimensions(packageId);
  const qty = normalizePackageQty(dims, qtyInput);
  const selectedCurrency = normalizePackageCurrency(currency);
  const taxMode: PackageTaxMode = selectedCurrency === "INR" ? "gst" : "lut";

  if (
    pkg.quoteOnly ||
    pkg.inrMonthly == null ||
    pkg.inrAnnual == null ||
    pkg.inrSetup == null
  ) {
    return {
      pkg,
      billing,
      currency: selectedCurrency,
      taxMode,
      qty,
      dims,
      usdPeriod: null as number | null,
      usdSetup: null as number | null,
      usdListPeriod: null as number | null,
      inrPeriod: null as number | null,
      inrSetup: null as number | null,
      inrListPeriod: null as number | null,
      inrSubtotal: null as number | null,
      inrGst: null as number | null,
      inrDue: null as number | null,
      listPeriod: null as number | null,
      factor: 1,
      needsQuote: true as const,
    };
  }

  const factor = bundleFactor(packageId, billing);
  const overLimit =
    (dims.users && qty.users > RATE_CARD.usersMaxOnline) ||
    (dims.codes && qty.codes > RATE_CARD.codesMaxOnline) ||
    (dims.visitorSites && qty.visitorSites > RATE_CARD.sitesMaxOnline) ||
    (dims.vehicleSites && qty.vehicleSites > RATE_CARD.sitesMaxOnline);

  if (overLimit) {
    return {
      pkg,
      billing,
      currency: selectedCurrency,
      taxMode,
      qty,
      dims,
      usdPeriod: null as number | null,
      usdSetup: null as number | null,
      usdListPeriod: null as number | null,
      inrPeriod: null as number | null,
      inrSetup: null as number | null,
      inrListPeriod: null as number | null,
      inrSubtotal: null as number | null,
      inrGst: null as number | null,
      inrDue: null as number | null,
      listPeriod: null as number | null,
      factor,
      needsQuote: true as const,
    };
  }

  const listPeriodInrValue = listPeriodInr(dims, qty, billing);
  const inrPeriod = Math.round(listPeriodInrValue * factor);
  const scale = Math.max(
    dims.users ? qty.users / RATE_CARD.faceUsersBase : 0,
    dims.codes ? qty.codes / RATE_CARD.qrCodesBase : 0,
    dims.visitorSites ? qty.visitorSites : 0,
    dims.vehicleSites ? qty.vehicleSites : 0,
    1,
  );
  const inrSetup = Math.round(pkg.inrSetup * Math.min(scale, 3));
  const usdPeriod = inrToUsd(inrPeriod);
  const usdSetup = inrToUsd(inrSetup);
  const inrSubtotal = inrPeriod + inrSetup;
  const taxed =
    taxMode === "gst"
      ? applyGst(inrSubtotal)
      : { taxable: inrSubtotal, gst: 0, total: inrSubtotal };

  return {
    pkg,
    billing,
    currency: selectedCurrency,
    taxMode,
    qty,
    dims,
    usdPeriod,
    usdSetup,
    usdListPeriod: inrToUsd(Math.round(listPeriodInrValue)),
    inrPeriod,
    inrSetup,
    inrListPeriod: Math.round(listPeriodInrValue),
    inrSubtotal: taxed.taxable,
    inrGst: taxed.gst,
    /** Razorpay payable in INR (with GST only for domestic INR mode). */
    inrDue: taxed.total,
    listPeriod: Math.round(listPeriodInrValue),
    factor,
    needsQuote: false as const,
  };
}

/** Plan comparison columns (paid packages first, then quote-only). */
export const COMPARISON_PACKAGE_IDS: SolutionPackageId[] = [
  "face",
  "qr-patrol",
  "visitor",
  "vehicle",
  "workforce-duo",
  "gate-duo",
  "site-ops",
  "vision-ai",
];

export type ComparisonCell = boolean | "limited" | "quote" | "addon";

export type ComparisonRow = {
  feature: string;
  values: Partial<Record<SolutionPackageId, ComparisonCell>>;
};

export type ComparisonGroup = {
  title: string;
  rows: ComparisonRow[];
};

export const PLAN_COMPARISON: ComparisonGroup[] = [
  {
    title: "Workforce & checkpoints",
    rows: [
      {
        feature: "Face biometric attendance",
        values: { face: true, "workforce-duo": true, "site-ops": true },
      },
      {
        feature: "QR checkpoint scan patrolling",
        values: { "qr-patrol": true, "workforce-duo": true, "site-ops": true },
      },
      {
        feature: "Pro-rata users (drag to scale)",
        values: {
          face: true,
          "workforce-duo": true,
          "site-ops": true,
        },
      },
      {
        feature: "Pro-rata QR codes (drag to scale)",
        values: {
          "qr-patrol": true,
          "workforce-duo": true,
          "site-ops": true,
        },
      },
    ],
  },
  {
    title: "Gate & site control",
    rows: [
      {
        feature: "Visitor management",
        values: { visitor: true, "gate-duo": true, "site-ops": true },
      },
      {
        feature: "Vehicle ANPR / boom barrier / SOS",
        values: { vehicle: true, "gate-duo": true, "site-ops": true },
      },
      {
        feature: "Visitor site scaling (drag)",
        values: {
          visitor: true,
          "gate-duo": true,
          "site-ops": true,
        },
      },
      {
        feature: "CCTV camera scaling (drag)",
        values: {
          vehicle: true,
          "gate-duo": true,
          "site-ops": true,
        },
      },
    ],
  },
  {
    title: "Operations & support",
    rows: [
      {
        feature: "Ticket Complaints Tracking System",
        values: {
          face: true,
          "qr-patrol": true,
          visitor: true,
          vehicle: true,
          "workforce-duo": true,
          "gate-duo": true,
          "site-ops": true,
          "vision-ai": true,
        },
      },
      {
        feature: "Mobile app access",
        values: {
          face: true,
          "qr-patrol": true,
          visitor: true,
          vehicle: true,
          "workforce-duo": true,
          "gate-duo": true,
          "site-ops": true,
          "vision-ai": "limited",
        },
      },
      {
        feature: "Web management console",
        values: {
          face: true,
          "qr-patrol": true,
          visitor: true,
          vehicle: true,
          "workforce-duo": true,
          "gate-duo": true,
          "site-ops": true,
          "vision-ai": true,
        },
      },
      {
        feature: "Real-time alerts & reports",
        values: {
          face: true,
          "qr-patrol": true,
          visitor: true,
          vehicle: true,
          "workforce-duo": true,
          "gate-duo": true,
          "site-ops": true,
          "vision-ai": true,
        },
      },
    ],
  },
  {
    title: "Vision AI & custom",
    rows: [
      {
        feature: "CCTV attendance / people counting",
        values: { "vision-ai": "quote" },
      },
      {
        feature: "ANPR & ID OCR",
        values: { "vision-ai": "quote" },
      },
      {
        feature: "Industry / Custom Build",
        values: { "vision-ai": "addon" },
      },
    ],
  },
];

/**
 * Target segments for the SmartPatrol daily outreach agent.
 * Rotates company types × industries × buyer roles.
 */

export type CompanyType =
  | "security-consultant"
  | "security-management"
  | "property-management"
  | "facility-management"
  | "corporate-security";

export type Industry =
  | "it-software"
  | "manufacturing"
  | "industrial-park"
  | "residential"
  | "commercial-real-estate"
  | "healthcare"
  | "campus-education"
  | "logistics"
  | "hospitality"
  | "multi-site-agency";

export type BuyerRole =
  | "MD"
  | "CEO"
  | "COO"
  | "CSO"
  | "Captain"
  | "Head of Security"
  | "Facility Manager"
  | "Property Manager";

export type OutreachSegment = {
  key: string;
  companyType: CompanyType;
  industry: Industry;
  role: BuyerRole;
  label: string;
  pain: string;
  angle: string;
  searchHints: string[];
};

export const COMPANY_TYPE_LABELS: Record<CompanyType, string> = {
  "security-consultant": "Security consultant / advisory firm",
  "security-management": "Security management company",
  "property-management": "Property management company",
  "facility-management": "Facility management company",
  "corporate-security": "Corporate / in-house security team",
};

export const INDUSTRY_LABELS: Record<Industry, string> = {
  "it-software": "IT / software industry",
  manufacturing: "Manufacturing",
  "industrial-park": "Industrial parks & factories",
  residential: "Residential societies / multifamily",
  "commercial-real-estate": "Commercial real estate",
  healthcare: "Hospitals & healthcare",
  "campus-education": "Campuses & education",
  logistics: "Warehousing & logistics",
  hospitality: "Hotels & hospitality",
  "multi-site-agency": "Multi-site security agencies",
};

const ROLE_BY_COMPANY: Record<CompanyType, BuyerRole[]> = {
  "security-consultant": ["MD", "CEO", "COO", "CSO"],
  "security-management": ["MD", "CEO", "COO", "CSO", "Captain", "Head of Security"],
  "property-management": ["MD", "CEO", "COO", "Property Manager"],
  "facility-management": ["MD", "CEO", "COO", "Facility Manager", "CSO"],
  "corporate-security": ["CSO", "COO", "Head of Security", "Captain", "Facility Manager"],
};

const INDUSTRIES_BY_COMPANY: Record<CompanyType, Industry[]> = {
  "security-consultant": [
    "it-software",
    "manufacturing",
    "commercial-real-estate",
    "healthcare",
    "multi-site-agency",
  ],
  "security-management": [
    "multi-site-agency",
    "manufacturing",
    "industrial-park",
    "residential",
    "logistics",
  ],
  "property-management": [
    "residential",
    "commercial-real-estate",
    "hospitality",
    "campus-education",
  ],
  "facility-management": [
    "it-software",
    "manufacturing",
    "healthcare",
    "campus-education",
    "commercial-real-estate",
  ],
  "corporate-security": [
    "it-software",
    "manufacturing",
    "logistics",
    "healthcare",
    "hospitality",
  ],
};

const PAIN: Record<CompanyType, string> = {
  "security-consultant":
    "Clients still ask for paper patrol proof, attendance disputes and messy gate logs.",
  "security-management":
    "Night shifts, missed checkpoints and buddy punching erode margins and client trust.",
  "property-management":
    "Peak-hour visitor queues and vehicle registers create complaints and weak audit trails.",
  "facility-management":
    "Multi-site FM contracts need one playbook for attendance, patrol and gate control.",
  "corporate-security":
    "Campus and plant security need live proof — not clipboards — for auditors and leadership.",
};

const ANGLE: Record<CompanyType, string> = {
  "security-consultant":
    "Recommend SmartPatrol as the digital stack behind your advisory engagements.",
  "security-management":
    "Give Captains and supervisors live QR tours, face attendance and ticket tracking.",
  "property-management":
    "Digitize visitor passes and ANPR boom lanes for societies and commercial towers.",
  "facility-management":
    "Standardize site ops across IT parks, plants and campuses from one operations platform.",
  "corporate-security":
    "Give CSO / COO visibility across attendance, patrols, visitors and vehicle gates.",
};

export function buildOutreachSegments(): OutreachSegment[] {
  const out: OutreachSegment[] = [];
  (Object.keys(COMPANY_TYPE_LABELS) as CompanyType[]).forEach((companyType) => {
    for (const industry of INDUSTRIES_BY_COMPANY[companyType]) {
      for (const role of ROLE_BY_COMPANY[companyType]) {
        const key = `${companyType}__${industry}__${role}`
          .toLowerCase()
          .replace(/\s+/g, "-");
        out.push({
          key,
          companyType,
          industry,
          role,
          label: `${role} · ${COMPANY_TYPE_LABELS[companyType]} · ${INDUSTRY_LABELS[industry]}`,
          pain: PAIN[companyType],
          angle: ANGLE[companyType],
          searchHints: [
            `${COMPANY_TYPE_LABELS[companyType]} ${INDUSTRY_LABELS[industry]} ${role}`,
            `${role} ${INDUSTRY_LABELS[industry]} security operations`,
            `${INDUSTRY_LABELS[industry]} facility security software buyer`,
          ],
        });
      }
    }
  });
  return out;
}

export const OUTREACH_SEGMENTS = buildOutreachSegments();

export function segmentForDay(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const now = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  const day = Math.floor((now - start) / 86_400_000);
  return OUTREACH_SEGMENTS[day % OUTREACH_SEGMENTS.length]!;
}

/** Seed rows sales can replace with real emails (status=pending until approved). */
export const OUTREACH_SEED_PROSPECTS: Array<{
  email: string;
  fullName: string;
  title: BuyerRole;
  organization: string;
  companyType: CompanyType;
  industry: Industry;
  region: string;
  country: string;
  website?: string;
  notes?: string;
}> = [
  {
    email: "sales+seed-security-agency@cloudgentechnologies.com",
    fullName: "Ops Lead",
    title: "Captain",
    organization: "Sample Security Management Co",
    companyType: "security-management",
    industry: "multi-site-agency",
    region: "india",
    country: "India",
    website: "https://www.cloudgentechnologies.com",
    notes: "Replace with real prospect emails via SQL/API before enabling OUTREACH_SEND_ENABLED.",
  },
  {
    email: "sales+seed-fm@cloudgentechnologies.com",
    fullName: "Facility Head",
    title: "Facility Manager",
    organization: "Sample Facility Management Co",
    companyType: "facility-management",
    industry: "it-software",
    region: "apac",
    country: "Singapore",
    website: "https://www.cloudgentechnologies.com",
  },
  {
    email: "sales+seed-pmc@cloudgentechnologies.com",
    fullName: "Property Director",
    title: "Property Manager",
    organization: "Sample Property Management Co",
    companyType: "property-management",
    industry: "residential",
    region: "emea",
    country: "United Arab Emirates",
    website: "https://www.cloudgentechnologies.com",
  },
  {
    email: "sales+seed-cso@cloudgentechnologies.com",
    fullName: "Chief Security Officer",
    title: "CSO",
    organization: "Sample Manufacturing Corp",
    companyType: "corporate-security",
    industry: "manufacturing",
    region: "us",
    country: "United States",
    website: "https://www.cloudgentechnologies.com",
  },
  {
    email: "sales+seed-consultant@cloudgentechnologies.com",
    fullName: "Managing Director",
    title: "MD",
    organization: "Sample Security Consultants",
    companyType: "security-consultant",
    industry: "commercial-real-estate",
    region: "india",
    country: "India",
    website: "https://www.cloudgentechnologies.com",
  },
];

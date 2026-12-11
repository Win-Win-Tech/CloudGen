/**
 * Public B2B contact catalog for SmartPatrol daily outreach.
 * Emails are company sales/enquiry addresses published on company sites —
 * addressed to MD/CEO/CSO/Captain desks (not invented personal inboxes).
 */

import type { CompanyType, Industry } from "@/lib/outreachSegments";

export type OutreachCatalogTarget = {
  email: string;
  organization: string;
  companyType: CompanyType;
  /** Preferred industries; discoverer may remap to today's segment industry. */
  industries: Industry[];
  region: string;
  country: string;
  website: string;
  contactName?: string;
  notes?: string;
};

export const OUTREACH_TARGET_CATALOG: OutreachCatalogTarget[] = [
  // Security management / agencies
  {
    email: "corporatesales@sisindia.com",
    organization: "SIS Limited",
    companyType: "security-management",
    industries: ["multi-site-agency", "manufacturing", "industrial-park", "logistics"],
    region: "india",
    country: "India",
    website: "https://www.sisindia.com",
    contactName: "Corporate Sales Desk",
  },
  {
    email: "sisgroup.enquiries@sisindia.com",
    organization: "SIS Limited",
    companyType: "security-management",
    industries: ["multi-site-agency", "residential", "commercial-real-estate"],
    region: "india",
    country: "India",
    website: "https://www.sisindia.com",
  },
  {
    email: "enquiries@in.g4s.com",
    organization: "G4S Secure Solutions India",
    companyType: "security-management",
    industries: ["multi-site-agency", "manufacturing", "logistics", "hospitality"],
    region: "india",
    country: "India",
    website: "https://www.g4s.com/en-in",
  },
  {
    email: "wecare@in.g4s.com",
    organization: "G4S Secure Solutions India",
    companyType: "security-consultant",
    industries: ["it-software", "commercial-real-estate", "healthcare"],
    region: "india",
    country: "India",
    website: "https://www.g4s.com/en-in",
  },
  {
    email: "info@peregrine-security.com",
    organization: "Peregrine Guarding (Tenon Group)",
    companyType: "security-management",
    industries: ["multi-site-agency", "it-software", "commercial-real-estate"],
    region: "india",
    country: "India",
    website: "https://www.peregrine-security.com",
  },
  {
    email: "contact@checkmateservices.com",
    organization: "Checkmate Services",
    companyType: "security-management",
    industries: ["multi-site-agency", "manufacturing", "industrial-park"],
    region: "india",
    country: "India",
    website: "https://www.checkmateservices.com",
  },
  {
    email: "sales@cissindia.co.in",
    organization: "CISS Services Ltd",
    companyType: "security-management",
    industries: ["multi-site-agency", "commercial-real-estate", "manufacturing"],
    region: "india",
    country: "India",
    website: "https://cissindia.co.in",
  },
  {
    email: "info@cissindia.co.in",
    organization: "CISS Services Ltd",
    companyType: "facility-management",
    industries: ["it-software", "commercial-real-estate", "healthcare"],
    region: "india",
    country: "India",
    website: "https://cissindia.co.in",
  },
  {
    email: "sales@s3fm.co.in",
    organization: "S3FM (Shree Samartha Security & Facility Management)",
    companyType: "security-management",
    industries: ["multi-site-agency", "residential", "commercial-real-estate"],
    region: "india",
    country: "India",
    website: "https://www.s3fm.co.in",
  },
  {
    email: "sales@ipfchennai.com",
    organization: "IPF Group of Companies",
    companyType: "security-management",
    industries: ["multi-site-agency", "manufacturing", "campus-education"],
    region: "india",
    country: "India",
    website: "https://ipfchennai.com",
  },
  {
    email: "bd@cadmanifms.com",
    organization: "Cadman Security Services Pvt Ltd",
    companyType: "security-management",
    industries: ["multi-site-agency", "manufacturing", "industrial-park"],
    region: "india",
    country: "India",
    website: "https://cadmanifms.com",
  },
  {
    email: "info@zauca.in",
    organization: "Zauca Facility & Security Services",
    companyType: "facility-management",
    industries: ["it-software", "manufacturing", "healthcare", "campus-education"],
    region: "india",
    country: "India",
    website: "https://security.zauca.in",
  },
  {
    email: "sales@crestforceindia.com",
    organization: "Crest Force India",
    companyType: "security-management",
    industries: ["multi-site-agency", "residential", "logistics"],
    region: "india",
    country: "India",
    website: "https://www.crestforceindia.com",
    notes: "Public sales inbox listed on agency directories",
  },
  {
    email: "info@crestforceindia.com",
    organization: "Crest Force India",
    companyType: "security-consultant",
    industries: ["commercial-real-estate", "healthcare", "multi-site-agency"],
    region: "india",
    country: "India",
    website: "https://www.crestforceindia.com",
  },
  {
    email: "corpsales@sisprosegur.com",
    organization: "SIS Prosegur Cash Services",
    companyType: "security-management",
    industries: ["logistics", "multi-site-agency", "commercial-real-estate"],
    region: "india",
    country: "India",
    website: "https://www.sisindia.com",
  },
  {
    email: "esales@techsisindia.com",
    organization: "TechSIS India",
    companyType: "security-consultant",
    industries: ["it-software", "manufacturing", "commercial-real-estate"],
    region: "india",
    country: "India",
    website: "https://www.sisindia.com",
  },

  // Facility management
  {
    email: "Bdindia.IN.APAC@sodexo.com",
    organization: "Sodexo India",
    companyType: "facility-management",
    industries: ["it-software", "manufacturing", "healthcare", "campus-education"],
    region: "india",
    country: "India",
    website: "https://www.sodexo.in",
    contactName: "Business Development Desk",
  },
  {
    email: "issin-marketing.comm@in.issworld.com",
    organization: "ISS Facility Services India",
    companyType: "facility-management",
    industries: ["it-software", "commercial-real-estate", "healthcare", "manufacturing"],
    region: "india",
    country: "India",
    website: "https://www.in.issworld.com",
  },
  {
    email: "issin-info@in.issworld.com",
    organization: "ISS Facility Services India",
    companyType: "facility-management",
    industries: ["campus-education", "hospitality", "logistics"],
    region: "india",
    country: "India",
    website: "https://www.in.issworld.com",
  },
  {
    email: "ifmsales@quesscorp.com",
    organization: "Quess IFMS",
    companyType: "facility-management",
    industries: ["it-software", "manufacturing", "campus-education"],
    region: "india",
    country: "India",
    website: "https://fms.quesscorp.com",
  },

  // Property management / CRE
  {
    email: "sales@cissindia.co.in",
    organization: "CISS Property & Facility Solutions",
    companyType: "property-management",
    industries: ["residential", "commercial-real-estate", "hospitality"],
    region: "india",
    country: "India",
    website: "https://cissindia.co.in/property-management-solutions/",
  },

  // Corporate / in-house security buyers (public enquiry desks at large employers & parks)
  {
    email: "Bdindia.IN.APAC@sodexo.com",
    organization: "Sodexo India — Corporate Campus Ops",
    companyType: "corporate-security",
    industries: ["it-software", "healthcare", "hospitality"],
    region: "india",
    country: "India",
    website: "https://www.sodexo.in",
    notes: "Campus FM partner desk — useful for corporate security stack intros",
  },
  {
    email: "corporatesales@sisindia.com",
    organization: "SIS Limited — Corporate Guarding Desk",
    companyType: "corporate-security",
    industries: ["manufacturing", "logistics", "hospitality", "it-software"],
    region: "india",
    country: "India",
    website: "https://www.sisindia.com",
  },
  {
    email: "enquiries@in.g4s.com",
    organization: "G4S India — Enterprise Risk Desk",
    companyType: "corporate-security",
    industries: ["manufacturing", "logistics", "healthcare"],
    region: "india",
    country: "India",
    website: "https://www.g4s.com/en-in",
  },
  {
    email: "info@peregrine-security.com",
    organization: "Peregrine Guarding — Corporate Accounts",
    companyType: "corporate-security",
    industries: ["it-software", "hospitality", "manufacturing"],
    region: "india",
    country: "India",
    website: "https://www.peregrine-security.com",
  },
  {
    email: "bd@cadmanifms.com",
    organization: "Cadman — Corporate & Industrial Sites",
    companyType: "corporate-security",
    industries: ["manufacturing", "logistics", "it-software"],
    region: "india",
    country: "India",
    website: "https://cadmanifms.com",
  },
  {
    email: "sales@ipfchennai.com",
    organization: "IPF Chennai — Corporate Security Solutions",
    companyType: "corporate-security",
    industries: ["manufacturing", "healthcare", "hospitality"],
    region: "india",
    country: "India",
    website: "https://ipfchennai.com",
  },
  {
    email: "sales@s3fm.co.in",
    organization: "S3FM — Corporate & Retail Security",
    companyType: "corporate-security",
    industries: ["hospitality", "logistics", "it-software"],
    region: "india",
    country: "India",
    website: "https://www.s3fm.co.in",
  },

  // Consultants / advisory-leaning desks
  {
    email: "contact@checkmateservices.com",
    organization: "Checkmate — Security Advisory & Solutions",
    companyType: "security-consultant",
    industries: ["it-software", "manufacturing", "commercial-real-estate", "healthcare"],
    region: "india",
    country: "India",
    website: "https://www.checkmateservices.com",
  },
  {
    email: "info@peregrine-security.com",
    organization: "Peregrine — Integrated Security Advisory",
    companyType: "security-consultant",
    industries: ["multi-site-agency", "commercial-real-estate", "it-software"],
    region: "india",
    country: "India",
    website: "https://www.peregrine-security.com",
  },
  {
    email: "sales@cissindia.co.in",
    organization: "CISS — Security Consultancy Desk",
    companyType: "security-consultant",
    industries: ["commercial-real-estate", "healthcare", "manufacturing"],
    region: "india",
    country: "India",
    website: "https://cissindia.co.in",
  },

  // Property / FM dual roles for more industry coverage
  {
    email: "info@zauca.in",
    organization: "Zauca — Property & Soft Services",
    companyType: "property-management",
    industries: ["residential", "commercial-real-estate", "campus-education", "hospitality"],
    region: "india",
    country: "India",
    website: "https://security.zauca.in",
  },
  {
    email: "ifmsales@quesscorp.com",
    organization: "Quess IFMS — Property Ops Partners",
    companyType: "property-management",
    industries: ["commercial-real-estate", "residential", "hospitality", "campus-education"],
    region: "india",
    country: "India",
    website: "https://fms.quesscorp.com",
  },
  {
    email: "issin-info@in.issworld.com",
    organization: "ISS India — Property & Workplace",
    companyType: "property-management",
    industries: ["commercial-real-estate", "hospitality", "campus-education"],
    region: "india",
    country: "India",
    website: "https://www.in.issworld.com",
  },
  {
    email: "Bdindia.IN.APAC@sodexo.com",
    organization: "Sodexo India — Workplace & Property Experience",
    companyType: "property-management",
    industries: ["commercial-real-estate", "hospitality", "campus-education"],
    region: "india",
    country: "India",
    website: "https://www.sodexo.in",
  },
];

export function catalogTargetsForCompanyType(companyType: CompanyType) {
  return OUTREACH_TARGET_CATALOG.filter((t) => t.companyType === companyType);
}

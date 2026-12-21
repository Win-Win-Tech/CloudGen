function canonicalSiteUrl() {
  const fallback = "https://www.cloudgentechnologies.com";
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/$/, "");
  try {
    const url = new URL(raw);
    if (url.hostname === "cloudgentechnologies.com") {
      url.hostname = "www.cloudgentechnologies.com";
    }
    url.protocol = "https:";
    return url.origin;
  } catch {
    return fallback;
  }
}

export const site = {
  name: "CloudGen Technologies",
  product: "SmartPatrol",
  productLine: "Smart Patrol - AI Video Analytics Security Surveillance",
  appName: "Guards",
  company: "CloudGen Technologies",
  tagline: "Smarter Solutions. Safer Communities.",
  description:
    "SmartPatrol by CloudGen Technologies — guard tour system and security operations software with QR checkpoint patrol, face biometric attendance, visitor management, vehicle ANPR with boom-barrier control and SOS alerts, CCTV Vision AI and CCTV AI surveillance SOS solutions for teams across India and worldwide.",
  url: canonicalSiteUrl(),
  /** Primary public contact + automated lead inbox (sales). */
  email: "sales@cloudgentechnologies.com",
  /**
   * Internal founder address — never shown on the website.
   * Used only to exclude this mailbox from automated lead CCs
   * (unless LEAD_COPY_FOUNDER=true).
   */
  founderEmail: "ravit@cloudgentechnologies.com",
  /** Default automated lead recipients (override with LEAD_INBOX env). */
  leadEmails: ["sales@cloudgentechnologies.com"] as const,
  supportEmail: "sales@cloudgentechnologies.com",
  phone: "+91 82483 59796",
  phoneHref: "tel:+918248359796",
  /**
   * Tawk.to property/widget (override via env if needed).
   * Worldwide Monitoring + agent notifications require Country Restriction OFF:
   * Tawk → Administration → Chat Widget → Availability Restriction →
   * Country Restriction OFF (also clear Countries filter in Active → Visitors).
   * Allow domains: www.cloudgentechnologies.com, cloudgentechnologies.com.
   * Server can enforce this when TAWK_API_KEY is set (/api/cron/tawk-global).
   */
  tawkPropertyId:
    process.env.NEXT_PUBLIC_TAWK_PROPERTY_ID || "6afb3da16e876a3cc05f8f42",
  tawkWidgetId: process.env.NEXT_PUBLIC_TAWK_WIDGET_ID || "default",
  address:
    "No. 3/634, Kalvi Nagar North, Alampatti, Nagamalai Pudukottai, Madurai, Tamil Nadu, India",
  playStoreUrl: "https://play.google.com/store/apps/details?id=com.guards.app",
  playStoreId: "com.guards.app",
  companyUrl: "https://www.cloudgentechnologies.com/",
  privacyUrl: "https://www.cloudgentechnologies.com/privacy",
  appVersion: "1.0.6",
  appSize: "77 MB",
  appRequires: "Android 7.0+",
  logo: "/brand/smartpatrol-logo.jpg",
} as const;

/** Primary navigation for the public site. */
export const nav = [
  { href: "/", label: "Home" },
  { href: "/solutions", label: "Solutions" },
  { href: "/pricing", label: "Pricing" },
  { href: "/testimonials", label: "Customers" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

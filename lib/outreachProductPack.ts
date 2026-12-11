/**
 * Short solution blurbs + subscription pricing for outreach emails.
 */

import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";
import {
  formatINR,
  SOLUTION_PACKAGES,
  type SolutionPackage,
} from "@/lib/solutions";

export type OutreachSolutionCard = {
  name: string;
  platform: string;
  blurb: string;
  href: string;
  campaignHref?: string;
};

export const OUTREACH_SOLUTION_CARDS: OutreachSolutionCard[] = [
  {
    name: "Face Biometric Attendance System",
    platform: "CCTV / Mobile App",
    blurb:
      "Live face punch with geofence checks — cut buddy punching and prove on-site presence.",
    href: absoluteUrl("/solutions/face-biometric-attendance"),
    campaignHref: absoluteUrl("/campaigns/face-biometric-attendance"),
  },
  {
    name: "QR Code Checkpoint Scan Patrolling",
    platform: "Mobile App",
    blurb:
      "Guards scan QR checkpoints for time & location proof — missed rounds show the same night.",
    href: absoluteUrl("/solutions/qr-checkpoint-guard-tour"),
    campaignHref: absoluteUrl("/campaigns/qr-checkpoint-patrol"),
  },
  {
    name: "QR Code Visitor Pass Management",
    platform: "Mobile App",
    blurb:
      "Digital visitor passes, host workflows and searchable gate logs for societies and campuses.",
    href: absoluteUrl("/solutions/visitor-management-system"),
    campaignHref: absoluteUrl("/campaigns/visitor-management"),
  },
  {
    name: "ANPR → Boom Barrier → Auto Gate Open/Close",
    platform: "CCTV / Mobile App",
    blurb:
      "Plate match, relay boom open/close, check-in/out, overstay alerts and blacklist/whitelist SOS.",
    href: absoluteUrl("/solutions/vehicle-management-system"),
    campaignHref: absoluteUrl("/campaigns/anpr-boom-barrier"),
  },
];

function moneyLine(pkg: SolutionPackage) {
  if (pkg.quoteOnly || pkg.inrMonthly == null) {
    return "Quote-only — talk to sales";
  }
  const annual = pkg.inrAnnual != null ? formatINR(pkg.inrAnnual) : null;
  const setup = pkg.inrSetup != null ? formatINR(pkg.inrSetup) : null;
  const usd =
    pkg.usdMonthly != null ? ` · ~$${pkg.usdMonthly}/mo USD planning` : "";
  return `${formatINR(pkg.inrMonthly)}/mo (${pkg.unitLimit})${
    annual ? ` · Annual ${annual} (10× monthly / 2 months free)` : ""
  }${setup ? ` · Setup ${setup}` : ""}${usd}`;
}

export function subscriptionPackagesForEmail() {
  return SOLUTION_PACKAGES.filter((p) =>
    ["face", "qr-patrol", "visitor", "vehicle", "workforce-duo", "gate-duo", "site-ops"].includes(
      p.id,
    ),
  ).map((pkg) => ({
    name: pkg.name,
    blurb: pkg.blurb,
    price: moneyLine(pkg),
    bestFor: pkg.bestFor,
  }));
}

/** Sales signature used on every outreach / daily digest email. */
export function outreachEmailSignatureText() {
  return [
    "Regards,",
    "Ravi T",
    "General Manager – Sales & Operation",
    site.company,
    site.address,
    `Mobile: ${site.phone}`,
    `Email: ${site.email} | ${site.founderEmail}`,
    `Website: ${site.companyUrl}`,
    "",
    "SmartPatrol | AI-Powered Smart Patrol Solutions",
    "Workforce Management | Security Operations | CCTV AI Analytics | Incident Management",
  ].join("\n");
}

export function outreachEmailSignatureHtml() {
  return `
    <p style="margin:24px 0 0;line-height:1.55;color:#1a1f2c;font-size:14px">
      Regards,<br/>
      <strong>Ravi T</strong><br/>
      General Manager – Sales &amp; Operation<br/>
      ${escape(site.company)}<br/>
      ${escape(site.address)}<br/>
      Mobile: <a href="${escape(site.phoneHref)}">${escape(site.phone)}</a><br/>
      Email: <a href="mailto:${escape(site.email)}">${escape(site.email)}</a>
      | <a href="mailto:${escape(site.founderEmail)}">${escape(site.founderEmail)}</a><br/>
      Website: <a href="${escape(site.companyUrl)}">${escape(site.companyUrl)}</a>
    </p>
    <p style="margin:12px 0 0;color:#5c6b7a;font-size:12px;line-height:1.5">
      <strong>SmartPatrol</strong> | AI-Powered Smart Patrol Solutions<br/>
      Workforce Management | Security Operations | CCTV AI Analytics | Incident Management
    </p>`;
}

export function companyContactBlock() {
  return outreachEmailSignatureText();
}

export function companyContactHtml() {
  return outreachEmailSignatureHtml();
}

function escape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function productPackText() {
  const solutions = OUTREACH_SOLUTION_CARDS.map(
    (s, i) =>
      `${i + 1}. ${s.name} (${s.platform})\n   ${s.blurb}\n   ${s.href}`,
  ).join("\n\n");
  const packages = subscriptionPackagesForEmail()
    .map((p) => `• ${p.name} — ${p.price}\n  ${p.blurb}`)
    .join("\n");
  return [
    "SOLUTIONS (short & sweet)",
    solutions,
    "",
    "SUBSCRIPTION MODEL & COST (INR rate card; annual = 10× monthly)",
    "Ticket Complaints Tracking included on every package.",
    packages,
    "",
    "Vision AI / Industry Suite / Custom Build = quote-only.",
    "",
    "FREE DEMO",
    absoluteUrl("/demo"),
    "",
    "COMPANY CONTACT",
    companyContactBlock(),
  ].join("\n");
}

export function productPackHtml() {
  const solutions = OUTREACH_SOLUTION_CARDS.map(
    (s) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e8eef4;vertical-align:top">
          <strong>${escape(s.name)}</strong>
          <span style="color:#5c6b7a;font-size:12px"> · ${escape(s.platform)}</span><br/>
          <span style="color:#5c6b7a;font-size:13px">${escape(s.blurb)}</span><br/>
          <a href="${escape(s.href)}" style="font-size:13px">Product page</a>
          ${
            s.campaignHref
              ? ` · <a href="${escape(s.campaignHref)}" style="font-size:13px">Campaign video</a>`
              : ""
          }
        </td>
      </tr>`,
  ).join("");

  const packages = subscriptionPackagesForEmail()
    .map(
      (p) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #e8eef4;vertical-align:top">
          <strong>${escape(p.name)}</strong><br/>
          <span style="color:#0b6e4f;font-size:13px;font-weight:600">${escape(p.price)}</span><br/>
          <span style="color:#5c6b7a;font-size:13px">${escape(p.blurb)}</span>
        </td>
      </tr>`,
    )
    .join("");

  return `
    <h3 style="margin:20px 0 8px;font-size:16px">Solutions</h3>
    <table style="width:100%;border-collapse:collapse">${solutions}</table>
    <h3 style="margin:20px 0 8px;font-size:16px">Subscription model &amp; cost</h3>
    <p style="margin:0 0 8px;color:#5c6b7a;font-size:13px">
      Monthly or annual (10× monthly = ~2 months free). Ticket Complaints Tracking included.
      Vision AI / Industry / Custom = quote-only.
    </p>
    <table style="width:100%;border-collapse:collapse">${packages}</table>
    <h3 style="margin:20px 0 8px;font-size:16px">Free demo</h3>
    <p style="margin:0 0 12px">
      <a href="${escape(absoluteUrl("/demo"))}" style="display:inline-block;background:#0b6e4f;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:700">
        Book a free SmartPatrol demo
      </a>
    </p>
    <h3 style="margin:20px 0 8px;font-size:16px">Company contact</h3>
    ${companyContactHtml()}
  `;
}

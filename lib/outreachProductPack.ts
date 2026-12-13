/**
 * Professional solution summary for outreach emails.
 * Covers the core SmartPatrol solutions and CCTV AI surveillance solutions.
 */

import { CCTV_AI_CAMPAIGNS, cctvAiCampaignPath } from "@/lib/cctvAiCampaigns";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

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

function cctvSolutionCards() {
  return CCTV_AI_CAMPAIGNS.map((campaign) => ({
    name: campaign.shortTitle,
    flow: campaign.flow,
    summary: campaign.summary,
    href: absoluteUrl(cctvAiCampaignPath(campaign.slug)),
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
  const cctv = cctvSolutionCards()
    .map(
      (s, i) =>
        `${i + 1}. ${s.name}\n   ${s.flow}\n   ${s.summary}\n   ${s.href}`,
    )
    .join("\n\n");
  return [
    `${site.product} helps security, facility, and operations teams run attendance, patrol, visitor, vehicle, and CCTV AI workflows from one platform.`,
    `Website: ${site.url}`,
    "",
    "CORE SOLUTIONS",
    solutions,
    "",
    "CCTV AI SURVEILLANCE SOLUTIONS",
    cctv,
    "",
    "FREE DEMO",
    absoluteUrl("/demo"),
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

  const cctv = cctvSolutionCards()
    .map(
      (s) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e8eef4;vertical-align:top">
          <strong>${escape(s.name)}</strong><br/>
          <span style="color:#0b6e4f;font-size:12px">${escape(s.flow)}</span><br/>
          <span style="color:#5c6b7a;font-size:13px">${escape(s.summary)}</span><br/>
          <a href="${escape(s.href)}" style="font-size:13px">View solution</a>
        </td>
      </tr>`,
    )
    .join("");

  return `
    <div style="margin:16px 0;padding:16px;border:1px solid #d9e2ec;border-radius:10px;background:#f7fafc">
      <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#5c6b7a">Solution summary</p>
      <p style="margin:0;font-size:14px">${escape(site.product)} helps security, facility, and operations teams run attendance, patrol, visitor, vehicle, and CCTV AI workflows from one platform.</p>
      <p style="margin:8px 0 0;font-size:13px">Website: <a href="${escape(site.url)}">${escape(site.url)}</a></p>
    </div>
    <h3 style="margin:20px 0 8px;font-size:16px">Core solutions</h3>
    <table style="width:100%;border-collapse:collapse">${solutions}</table>
    <h3 style="margin:20px 0 8px;font-size:16px">CCTV AI surveillance solutions</h3>
    <table style="width:100%;border-collapse:collapse">${cctv}</table>
    <h3 style="margin:20px 0 8px;font-size:16px">Free demo</h3>
    <p style="margin:0 0 12px">
      <a href="${escape(absoluteUrl("/demo"))}" style="display:inline-block;background:#0b6e4f;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:700">
        Book a free SmartPatrol demo
      </a>
    </p>
  `;
}

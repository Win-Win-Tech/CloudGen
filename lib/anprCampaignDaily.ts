import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export type AnprCampaignPack = {
  dateKey: string;
  theme: string;
  pageUrl: string;
  solutionUrl: string;
  facebookMessage: string;
  emailHeadline: string;
  emailBody: string;
  hashtags: string[];
};

const CONTACT_BLOCK = [
  site.company,
  `Mobile: ${site.phone}`,
  `Email: ${site.email}`,
  `Website: ${site.companyUrl}`,
  "SmartPatrol | AI-Powered Smart Patrol Solutions",
  "Workforce Management | Security Operations | CCTV AI Analytics | Incident Management",
].join("\n");

const VARIATIONS: Array<{
  theme: string;
  headline: string;
  body: string;
  facebookHook: string;
}> = [
  {
    theme: "CCTV ANPR + boom barrier auto open/close",
    headline: "Registered vehicles. Hands-free gates.",
    body: "SmartPatrol Vehicle reads number plates on your CCTV ANPR camera, then auto-opens and closes the boom barrier for registered vehicles — with a clear digital log for security and management.",
    facebookHook:
      "CCTV ANPR + boom barrier automation for registered vehicles",
  },
  {
    theme: "Gate camera → plate match → barrier open",
    headline: "From plate read to barrier open — in seconds.",
    body: "As a vehicle approaches, SmartPatrol matches the plate against your registered list. Allowed vehicles get relay-driven boom open/close. Unknown or blacklisted plates can trigger SOS for the desk.",
    facebookHook: "Plate matched → boom opens → lane stays secure",
  },
  {
    theme: "Daily gate visibility for management",
    headline: "Management sees every gate day — without chasing paper.",
    body: "Pair SmartPatrol Vehicle ANPR with daily email digests so management gets entries, exceptions and proof of boom control — while the Facebook Page keeps sharing how CloudGen digitizes site gates.",
    facebookHook: "Daily gate proof for management + automated site control",
  },
  {
    theme: "Factory & campus ANPR boom lanes",
    headline: "Busy main lanes deserve camera-first ANPR.",
    body: "Fixed CCTV ANPR is ideal for factory and campus main gates. SmartPatrol drives the boom via relay for registered fleet and staff vehicles, then closes after passage so the lane never stays open by accident.",
    facebookHook: "Factory & campus gates: ANPR boom open/close for registered fleet",
  },
  {
    theme: "Blacklist / whitelist SOS at the barrier",
    headline: "Allow the right plates. Alert on the rest.",
    body: "Whitelist trusted vehicles for priority open. Blacklist risky plates so the boom stays down and supervisors get SOS. Same SmartPatrol stack for CCTV ANPR lanes across India and worldwide.",
    facebookHook: "Whitelist open · Blacklist SOS · ANPR boom control",
  },
  {
    theme: "Replace the manual vehicle register",
    headline: "Stop writing plate numbers by hand.",
    body: "Manual gate registers miss cars and slow the line. SmartPatrol CCTV ANPR + boom barrier automation logs every allowed entry and keeps management in the loop with automated daily reporting.",
    facebookHook: "Replace paper vehicle registers with CCTV ANPR + boom automation",
  },
];

function dayIndex(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const now = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor((now - start) / 86_400_000);
}

export function getAnprCampaignPack(date = new Date()): AnprCampaignPack {
  const pick = VARIATIONS[dayIndex(date) % VARIATIONS.length]!;
  const pageUrl = absoluteUrl("/campaigns/anpr-boom-barrier");
  const solutionUrl = absoluteUrl("/solutions/vehicle-management-system");
  const hashtags = [
    "#SmartPatrol",
    "#CloudGen",
    "#ANPR",
    "#BoomBarrier",
    "#VehicleManagement",
    "#CCTVAI",
    "#SecurityOperations",
    "#India",
  ];

  const facebookMessage = [
    pick.facebookHook,
    "",
    pick.body,
    "",
    `Watch the campaign: ${pageUrl}`,
    `Product details: ${solutionUrl}`,
    "",
    "Book a demo with CloudGen Technologies.",
    `Mobile: ${site.phone}`,
    `Web: ${site.companyUrl}`,
    "",
    hashtags.join(" "),
  ].join("\n");

  return {
    dateKey: date.toISOString().slice(0, 10),
    theme: pick.theme,
    pageUrl,
    solutionUrl,
    facebookMessage,
    emailHeadline: pick.headline,
    emailBody: pick.body,
    hashtags,
  };
}

export function anprCampaignContactBlock() {
  return CONTACT_BLOCK;
}

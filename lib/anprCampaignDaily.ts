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
  /** Public path under /public for today's rotating visual */
  visualPath: string;
  /** Absolute URL Meta can fetch for /photos */
  visualUrl: string;
  visualId: string;
};

const CONTACT_BLOCK = [
  site.company,
  `Mobile: ${site.phone}`,
  `Email: ${site.email}`,
  `Website: ${site.companyUrl}`,
  "SmartPatrol | AI-Powered Smart Patrol Solutions",
  "Workforce Management | Security Operations | CCTV AI Analytics | Incident Management",
].join("\n");

/**
 * Daily rotating ANPR campaign themes + matching visuals.
 * Visual files live in /public/campaigns/anpr-daily/ (built by
 * scripts/build_anpr_daily_visuals.py). Keep order in sync with that script.
 */
const VARIATIONS: Array<{
  theme: string;
  headline: string;
  body: string;
  facebookHook: string;
  visualId: string;
  visualPath: string;
}> = [
  {
    theme: "CCTV ANPR + boom barrier auto open/close",
    headline: "Registered vehicles. Hands-free gates.",
    body: "SmartPatrol Vehicle reads number plates on your CCTV ANPR camera, then auto-opens and closes the boom barrier for registered vehicles — with a clear digital log for security and management.",
    facebookHook:
      "CCTV ANPR + boom barrier automation for registered vehicles",
    visualId: "01-anpr-open-close",
    visualPath: "/campaigns/anpr-daily/01-anpr-open-close.jpg",
  },
  {
    theme: "Gate camera → plate match → barrier open",
    headline: "From plate read to barrier open — in seconds.",
    body: "As a vehicle approaches, SmartPatrol matches the plate against your registered list. Allowed vehicles get relay-driven boom open/close. Unknown or blacklisted plates can trigger SOS for the desk.",
    facebookHook: "Plate matched → boom opens → lane stays secure",
    visualId: "02-plate-match",
    visualPath: "/campaigns/anpr-daily/02-plate-match.jpg",
  },
  {
    theme: "Daily gate visibility for management",
    headline: "Management sees every gate day — without chasing paper.",
    body: "Pair SmartPatrol Vehicle ANPR with daily email digests so management gets entries, exceptions and proof of boom control — while the Facebook Page keeps sharing how CloudGen digitizes site gates.",
    facebookHook: "Daily gate proof for management + automated site control",
    visualId: "03-daily-report",
    visualPath: "/campaigns/anpr-daily/03-daily-report.jpg",
  },
  {
    theme: "Factory & campus ANPR boom lanes",
    headline: "Busy main lanes deserve camera-first ANPR.",
    body: "Fixed CCTV ANPR is ideal for factory and campus main gates. SmartPatrol drives the boom via relay for registered fleet and staff vehicles, then closes after passage so the lane never stays open by accident.",
    facebookHook: "Factory & campus gates: ANPR boom open/close for registered fleet",
    visualId: "04-factory-campus",
    visualPath: "/campaigns/anpr-daily/04-factory-campus.jpg",
  },
  {
    theme: "Blacklist / whitelist SOS at the barrier",
    headline: "Allow the right plates. Alert on the rest.",
    body: "Whitelist trusted vehicles for priority open. Blacklist risky plates so the boom stays down and supervisors get SOS. Same SmartPatrol stack for CCTV ANPR lanes across India and worldwide.",
    facebookHook: "Whitelist open · Blacklist SOS · ANPR boom control",
    visualId: "05-sos-lists",
    visualPath: "/campaigns/anpr-daily/05-sos-lists.jpg",
  },
  {
    theme: "Replace the manual vehicle register",
    headline: "Stop writing plate numbers by hand.",
    body: "Manual gate registers miss cars and slow the line. SmartPatrol CCTV ANPR + boom barrier automation logs every allowed entry and keeps management in the loop with automated daily reporting.",
    facebookHook: "Replace paper vehicle registers with CCTV ANPR + boom automation",
    visualId: "06-no-paper",
    visualPath: "/campaigns/anpr-daily/06-no-paper.jpg",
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
  const visualUrl = absoluteUrl(pick.visualPath);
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
    `Watch the campaign video: ${pageUrl}`,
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
    visualPath: pick.visualPath,
    visualUrl,
    visualId: pick.visualId,
  };
}

export function anprCampaignContactBlock() {
  return CONTACT_BLOCK;
}

export function anprDailyVisualCount() {
  return VARIATIONS.length;
}

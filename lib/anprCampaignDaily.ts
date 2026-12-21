import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export type AnprCampaignPack = {
  dateKey: string;
  theme: string;
  pageUrl: string;
  solutionUrl: string;
  facebookMessage: string;
  /** Short caption for X / Twitter (≤280 chars) */
  xMessage: string;
  emailHeadline: string;
  emailBody: string;
  hashtags: string[];
  /** Today's rotating video id */
  visualId: string;
  /** Public path to today's MP4 */
  videoPath: string;
  /** Absolute URL Meta fetches for /videos file_url */
  videoUrl: string;
  /** Public path to today's poster image (email preview) */
  posterPath: string;
  posterUrl: string;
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
 * Daily rotating ANPR campaign themes + matching short videos.
 * Videos live in /public/campaigns/anpr-daily-videos/ (built by
 * scripts/build_anpr_daily_videos.py). Keep order/ids in sync with that script.
 */
const VARIATIONS: Array<{
  theme: string;
  headline: string;
  body: string;
  facebookHook: string;
  visualId: string;
  videoPath: string;
  posterPath: string;
}> = [
  {
    theme: "CCTV ANPR + boom barrier auto open/close",
    headline: "Registered vehicles. Hands-free gates.",
    body: "SmartPatrol Vehicle reads number plates on your CCTV ANPR camera, then auto-opens and closes the boom barrier for registered vehicles — with a clear digital log for security and management.",
    facebookHook:
      "CCTV ANPR + boom barrier automation for registered vehicles",
    visualId: "01-anpr-open-close",
    videoPath: "/campaigns/anpr-daily-videos/01-anpr-open-close.mp4",
    posterPath: "/campaigns/anpr-daily-videos/01-anpr-open-close-poster.jpg",
  },
  {
    theme: "Gate camera → plate match → barrier open",
    headline: "From plate read to barrier open — in seconds.",
    body: "As a vehicle approaches, SmartPatrol matches the plate against your registered list. Allowed vehicles get relay-driven boom open/close. Unknown or blacklisted plates can trigger SOS for the desk.",
    facebookHook: "Plate matched → boom opens → lane stays secure",
    visualId: "02-plate-match",
    videoPath: "/campaigns/anpr-daily-videos/02-plate-match.mp4",
    posterPath: "/campaigns/anpr-daily-videos/02-plate-match-poster.jpg",
  },
  {
    theme: "Daily gate visibility for management",
    headline: "Management sees every gate day — without chasing paper.",
    body: "Pair SmartPatrol Vehicle ANPR with daily email digests so management gets entries, exceptions and proof of boom control — while the Facebook Page keeps sharing how CloudGen digitizes site gates.",
    facebookHook: "Daily gate proof for management + automated site control",
    visualId: "03-daily-report",
    videoPath: "/campaigns/anpr-daily-videos/03-daily-report.mp4",
    posterPath: "/campaigns/anpr-daily-videos/03-daily-report-poster.jpg",
  },
  {
    theme: "Factory & campus ANPR boom lanes",
    headline: "Busy main lanes deserve camera-first ANPR.",
    body: "Fixed CCTV ANPR is ideal for factory and campus main gates. SmartPatrol drives the boom via relay for registered fleet and staff vehicles, then closes after passage so the lane never stays open by accident.",
    facebookHook: "Factory & campus gates: ANPR boom open/close for registered fleet",
    visualId: "04-factory-campus",
    videoPath: "/campaigns/anpr-daily-videos/04-factory-campus.mp4",
    posterPath: "/campaigns/anpr-daily-videos/04-factory-campus-poster.jpg",
  },
  {
    theme: "Blacklist / whitelist SOS at the barrier",
    headline: "Allow the right plates. Alert on the rest.",
    body: "Whitelist trusted vehicles for priority open. Blacklist risky plates so the boom stays down and supervisors get SOS. Same SmartPatrol stack for CCTV ANPR lanes across India and worldwide.",
    facebookHook: "Whitelist open · Blacklist SOS · ANPR boom control",
    visualId: "05-sos-lists",
    videoPath: "/campaigns/anpr-daily-videos/05-sos-lists.mp4",
    posterPath: "/campaigns/anpr-daily-videos/05-sos-lists-poster.jpg",
  },
  {
    theme: "Replace the manual vehicle register",
    headline: "Stop writing plate numbers by hand.",
    body: "Manual gate registers miss cars and slow the line. SmartPatrol CCTV ANPR + boom barrier automation logs every allowed entry and keeps management in the loop with automated daily reporting.",
    facebookHook: "Replace paper vehicle registers with CCTV ANPR + boom automation",
    visualId: "06-no-paper",
    videoPath: "/campaigns/anpr-daily-videos/06-no-paper.mp4",
    posterPath: "/campaigns/anpr-daily-videos/06-no-paper-poster.jpg",
  },
  {
    theme: "Check-in, check-out and overstay alerts",
    headline: "Know who is still inside the gate.",
    body: "SmartPatrol Vehicle logs check-in on entry and check-out on exit, and can raise overstay alerts when a vehicle remains beyond the allowed time — so parking and security stay accountable.",
    facebookHook: "ANPR check-in / check-out with overstay alerts",
    visualId: "07-overstay-alerts",
    videoPath: "/campaigns/anpr-daily-videos/07-overstay-alerts.mp4",
    posterPath: "/campaigns/anpr-daily-videos/07-overstay-alerts-poster.jpg",
  },
];

function dayIndex(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const now = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor((now - start) / 86_400_000);
}

export function getAnprCampaignPack(date = new Date()): AnprCampaignPack {
  const pick = VARIATIONS[dayIndex(date) % VARIATIONS.length]!;
  const pageUrl = absoluteUrl("/solutions/vehicle-management-system");
  const solutionUrl = absoluteUrl("/solutions/vehicle-management-system");
  const videoUrl = absoluteUrl(pick.videoPath);
  const posterUrl = absoluteUrl(pick.posterPath);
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
    `Full campaign page: ${pageUrl}`,
    `Product details: ${solutionUrl}`,
    "",
    "Book a demo with CloudGen Technologies.",
    `Mobile: ${site.phone}`,
    `Web: ${site.companyUrl}`,
    "",
    hashtags.join(" "),
  ].join("\n");

  const xTags = hashtags.slice(0, 4).join(" ");
  const xFull = `${pick.facebookHook}\n\n${pageUrl}\n\n${xTags}`;
  const xShort = `${pick.facebookHook}\n${pageUrl}\n${xTags}`;
  const xMessage = (xFull.length <= 280 ? xFull : xShort).slice(0, 280);

  return {
    dateKey: date.toISOString().slice(0, 10),
    theme: pick.theme,
    pageUrl,
    solutionUrl,
    facebookMessage,
    xMessage,
    emailHeadline: pick.headline,
    emailBody: pick.body,
    hashtags,
    visualId: pick.visualId,
    videoPath: pick.videoPath,
    videoUrl,
    posterPath: pick.posterPath,
    posterUrl,
  };
}

export function anprCampaignContactBlock() {
  return CONTACT_BLOCK;
}

export function anprDailyVideoCount() {
  return VARIATIONS.length;
}

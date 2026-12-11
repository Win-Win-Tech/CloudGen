import {
  ANPR_DAILY_VIDEOS,
  CAMPAIGN_SOLUTIONS,
  dayOfYearUtc,
  regionForDay,
  solutionForDay,
  type CampaignSolution,
  type CampaignSolutionId,
} from "@/lib/campaignSolutions";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export type SolutionsCampaignPack = {
  dateKey: string;
  sequenceIndex: number;
  solutionId: CampaignSolutionId;
  solution: CampaignSolution;
  region: ReturnType<typeof regionForDay>;
  theme: string;
  headline: string;
  body: string;
  facebookHook: string;
  pageUrl: string;
  solutionUrl: string;
  blogUrl: string;
  blogSlug: string;
  facebookMessage: string;
  youtubeTitle: string;
  youtubeDescription: string;
  hashtags: string[];
  visualId: string;
  videoPath: string;
  videoUrl: string;
  posterPath: string;
  posterUrl: string;
};

type ThemeVariation = {
  theme: string;
  headline: string;
  body: string;
  facebookHook: string;
};

const FACE_VARIATIONS: ThemeVariation[] = [
  {
    theme: "Mobile face biometric attendance with geofence",
    headline: "Punch with your face — only on site.",
    body: "SmartPatrol Face Biometric Attendance captures live face punches on the Guards Android app with geofence checks so buddy punching and off-site punches stop draining agency margins.",
    facebookHook: "CCTV / mobile face biometric attendance for security & workforce teams",
  },
  {
    theme: "Liveness-aware attendance for multi-site agencies",
    headline: "Prove who really booked on.",
    body: "Liveness-aware face capture plus site geofences give supervisors a cleaner attendance trail across factories, campuses, hospitals and multi-city contracts.",
    facebookHook: "Stop buddy punching with live face attendance + geofence",
  },
  {
    theme: "Attendance that feeds payroll cleanly",
    headline: "Cleaner punches. Cleaner payroll inputs.",
    body: "Replace shared tablets and paper registers with SmartPatrol face attendance. Ticket Complaints Tracking is included so late punches and site issues have owners.",
    facebookHook: "Face attendance that supervisors and payroll can trust",
  },
  {
    theme: "Workforce Duo: face + QR patrol",
    headline: "Attendance and patrol on one stack.",
    body: "Start with Face Attendance, then add QR Checkpoint in Workforce Duo when clients also demand proof of rounds — without ripping out your punch workflow.",
    facebookHook: "Face attendance + QR patrol — Workforce Duo for field teams",
  },
];

const PATROL_VARIATIONS: ThemeVariation[] = [
  {
    theme: "QR checkpoint scan patrolling with time & location proof",
    headline: "Every checkpoint. Timestamped.",
    body: "SmartPatrol QR Code Checkpoint Scan Patrolling turns doors, stairwells and perimeter corners into scan events so missed rounds show up the same night — not after an incident.",
    facebookHook: "Mobile QR checkpoint patrol — proof of every guard tour",
  },
  {
    theme: "Replace clipboard patrol books",
    headline: "Paper patrol books fail night shifts.",
    body: "Clipboard logs are easy to fill in after the fact. QR checkpoint scanning creates an audit trail supervisors and clients can actually trust.",
    facebookHook: "Digitize guard tours with QR checkpoint scanning",
  },
  {
    theme: "Supervisor visibility without radio chase",
    headline: "See missed scans before the morning briefing.",
    body: "Operations leads review checkpoint completion instead of chasing radios. Ticket Complaints Tracking sits beside patrol so hazards do not die in chat apps.",
    facebookHook: "Missed-scan alerts for security supervisors",
  },
  {
    theme: "Multi-site patrol playbook",
    headline: "One patrol playbook across every site.",
    body: "Agencies and FM teams run the same QR tour model across condominiums, factories and commercial towers — with role-based supervisor access per site.",
    facebookHook: "Multi-site QR guard tour software for agencies & FM",
  },
];

const VISITOR_VARIATIONS: ThemeVariation[] = [
  {
    theme: "QR visitor pass management at the gate",
    headline: "Digital visitor passes. Searchable logs.",
    body: "SmartPatrol QR Visitor Pass (Mobile App) shortens peak-hour check-in and keeps host, purpose and pass records you can find after an incident — not buried in a notebook.",
    facebookHook: "Mobile QR visitor pass management for gates & lobbies",
  },
  {
    theme: "Faster lobbies for societies and offices",
    headline: "Evening peaks without the clipboard chaos.",
    body: "Residential societies, office towers and campuses standardize visitor check-in with digital passes and staff-led workflows designed for busy gates.",
    facebookHook: "Visitor management that keeps peak-hour gates moving",
  },
  {
    theme: "Roll out one property at a time",
    headline: "Prove value on one site, then expand.",
    body: "Per-site licensing lets RWAs and facility teams pilot a single tower or campus before portfolio rollout — with Ticket Complaints Tracking included.",
    facebookHook: "Per-site QR visitor passes for societies & campuses",
  },
  {
    theme: "Visitor + vehicle at the same gate",
    headline: "People and plates on one commercial path.",
    body: "When the same boom handles guests and cars, Gate Duo pairs QR Visitor Pass with ANPR Vehicle — boom open/close, overstay and blacklist / whitelist SOS.",
    facebookHook: "Visitor passes + ANPR boom control — Gate Duo",
  },
];

const VEHICLE_VARIATIONS: ThemeVariation[] = [
  {
    theme: "CCTV ANPR + boom barrier auto open/close",
    headline: "Registered vehicles. Hands-free gates.",
    body: "SmartPatrol ANPR Vehicle reads number plates on CCTV or mobile, then auto-opens and closes the boom for registered vehicles — with a clear digital log for security and management.",
    facebookHook: "CCTV ANPR + boom barrier automation for registered vehicles",
  },
  {
    theme: "Gate camera → plate match → barrier open",
    headline: "From plate read to barrier open — in seconds.",
    body: "As a vehicle approaches, SmartPatrol matches the plate against your registered list. Allowed vehicles get relay-driven boom open/close. Unknown or blacklisted plates can trigger SOS.",
    facebookHook: "Plate matched → boom opens → lane stays secure",
  },
  {
    theme: "Blacklist / whitelist SOS at the barrier",
    headline: "Allow the right plates. Alert on the rest.",
    body: "Whitelist trusted vehicles for priority open. Blacklist risky plates so the boom stays down and supervisors get SOS — same stack for CCTV and mobile ANPR lanes.",
    facebookHook: "Whitelist open · Blacklist SOS · ANPR boom control",
  },
  {
    theme: "Check-in, check-out and overstay alerts",
    headline: "Know who is still inside the gate.",
    body: "Log check-in on entry and check-out on exit, then raise overstay alerts when a vehicle remains beyond the allowed time — so parking and security stay accountable.",
    facebookHook: "ANPR check-in / check-out with overstay alerts",
  },
  {
    theme: "Replace the manual vehicle register",
    headline: "Stop writing plate numbers by hand.",
    body: "Manual gate registers miss cars and slow the line. CCTV / mobile ANPR + boom barrier automation logs every allowed entry and keeps management in the loop.",
    facebookHook: "Replace paper vehicle registers with ANPR + boom automation",
  },
  {
    theme: "Factory & campus ANPR boom lanes",
    headline: "Busy main lanes deserve camera-first ANPR.",
    body: "Fixed CCTV ANPR is ideal for factory and campus main gates. SmartPatrol drives the boom via relay for registered fleet and staff vehicles, then closes after passage.",
    facebookHook: "Factory & campus gates: ANPR boom open/close for registered fleet",
  },
  {
    theme: "Daily gate visibility for management",
    headline: "Management sees every gate day — without chasing paper.",
    body: "Pair SmartPatrol Vehicle ANPR with clear digital logs and campaign reporting so management gets entries, exceptions and proof of boom control.",
    facebookHook: "Daily gate proof for management + automated site control",
  },
];

const VARIATIONS: Record<CampaignSolutionId, ThemeVariation[]> = {
  "face-attendance": FACE_VARIATIONS,
  "qr-patrol": PATROL_VARIATIONS,
  visitor: VISITOR_VARIATIONS,
  vehicle: VEHICLE_VARIATIONS,
};

function countryHashtags(region: ReturnType<typeof regionForDay>): string[] {
  const country = region.country;
  const tag = `#${country.shortName.replace(/[^a-zA-Z0-9]+/g, "")}`;
  const macro =
    country.region === "india"
      ? ["#India", "#TamilNadu"]
      : country.region === "apac"
        ? ["#APAC"]
        : country.region === "emea"
          ? ["#EMEA"]
          : ["#USA", "#UnitedStates"];
  return [...macro, tag].filter(Boolean);
}

function regionBodySuffix(region: ReturnType<typeof regionForDay>) {
  return `Built for ${region.country.name} — ${region.country.hubs.slice(0, 3).join(", ")}.`;
}

export function blogSlugForDay(
  dateKey: string,
  solutionId: CampaignSolutionId,
  countrySlug: string,
) {
  return `daily-${dateKey}-${solutionId}-${countrySlug}`;
}

export function getSolutionsCampaignPack(date = new Date()): SolutionsCampaignPack {
  const day = dayOfYearUtc(date);
  const solution = solutionForDay(date);
  const region = regionForDay(date);
  const variations = VARIATIONS[solution.id];
  const variation = variations[Math.floor(day / CAMPAIGN_SOLUTIONS.length) % variations.length]!;

  let visualId = `${solution.id}-campaign`;
  let videoPath = solution.videoPath;
  let posterPath = solution.posterPath;

  if (solution.id === "vehicle") {
    const anpr = ANPR_DAILY_VIDEOS[day % ANPR_DAILY_VIDEOS.length]!;
    visualId = anpr.visualId;
    videoPath = anpr.videoPath;
    posterPath = anpr.posterPath;
  }

  const dateKey = date.toISOString().slice(0, 10);
  const blogSlug = blogSlugForDay(dateKey, solution.id, region.country.slug);
  const pageUrl = absoluteUrl(solution.campaignPath);
  const solutionUrl = absoluteUrl(`/solutions/${solution.pillarSlug}`);
  const countryUrl = absoluteUrl(`/regions/${region.country.slug}`);
  const blogUrl = absoluteUrl(`/blog/${blogSlug}`);
  const videoUrl = absoluteUrl(videoPath);
  const posterUrl = absoluteUrl(posterPath);

  const hashtags = [
    ...solution.hashtags,
    ...countryHashtags(region),
  ].filter((tag, i, arr) => arr.indexOf(tag) === i);

  const body = `${variation.body} ${regionBodySuffix(region)}`;
  const theme = `${variation.theme} · ${region.country.shortName}`;

  const facebookMessage = [
    variation.facebookHook,
    "",
    body,
    "",
    `Campaign video: ${pageUrl}`,
    `Product details: ${solutionUrl}`,
    `${region.country.name} overview: ${countryUrl}`,
    `Today's guide: ${blogUrl}`,
    "",
    "Book a demo with CloudGen Technologies.",
    `Mobile: ${site.phone}`,
    `Web: ${site.companyUrl}`,
    "",
    hashtags.join(" "),
  ].join("\n");

  const youtubeTitle = `SmartPatrol · ${solution.label} · ${region.country.shortName}`
    .slice(0, 100);

  const youtubeDescription = [
    variation.headline,
    "",
    body,
    "",
    `Solution: ${solution.productName}`,
    `Platform: ${solution.platform}`,
    `Country focus: ${region.country.name} (${region.id.toUpperCase()})`,
    "",
    `Campaign: ${pageUrl}`,
    `Product: ${solutionUrl}`,
    `Country page: ${countryUrl}`,
    `Guide: ${blogUrl}`,
    "",
    `Company: ${site.company}`,
    `Web: ${site.url}`,
    `Contact: ${site.phone}`,
    "",
    hashtags.join(" "),
  ].join("\n");

  return {
    dateKey,
    sequenceIndex: day % CAMPAIGN_SOLUTIONS.length,
    solutionId: solution.id,
    solution,
    region,
    theme,
    headline: variation.headline,
    body,
    facebookHook: variation.facebookHook,
    pageUrl,
    solutionUrl,
    blogUrl,
    blogSlug,
    facebookMessage,
    youtubeTitle,
    youtubeDescription,
    hashtags,
    visualId,
    videoPath,
    videoUrl,
    posterPath,
    posterUrl,
  };
}

export function solutionsCampaignContactBlock() {
  return [
    site.company,
    `Mobile: ${site.phone}`,
    `Email: ${site.email}`,
    `Website: ${site.companyUrl}`,
    "SmartPatrol | AI-Powered Smart Patrol Solutions",
    "Face Attendance | QR Patrol | Visitor Pass | ANPR Vehicle",
  ].join("\n");
}

export function solutionsCampaignSequenceLabel(date = new Date()) {
  const pack = getSolutionsCampaignPack(date);
  return `Day ${pack.sequenceIndex + 1}/4 · ${pack.solution.label} · ${pack.region.label}`;
}

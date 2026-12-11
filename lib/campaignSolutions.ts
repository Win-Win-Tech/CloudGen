/**
 * Core SmartPatrol solutions used for regional SEO, daily blogs,
 * and sequential Facebook / YouTube campaign posting.
 */

export type CampaignRegion = "india" | "apac" | "emea" | "us";

export type CampaignSolutionId =
  | "face-attendance"
  | "qr-patrol"
  | "visitor"
  | "vehicle";

export type CampaignSolution = {
  id: CampaignSolutionId;
  /** Short label for emails / digests */
  label: string;
  /** Product marketing name */
  productName: string;
  platform: string;
  /** SEO pillar slug under /solutions */
  pillarSlug: string;
  /** Campaign landing page */
  campaignPath: string;
  /** Pricing / package deep link */
  packageHref: string;
  /** Default campaign MP4 (public path) */
  videoPath: string;
  posterPath: string;
  hashtags: string[];
  relatedSlugs: string[];
};

export const CAMPAIGN_REGIONS: Array<{
  id: CampaignRegion;
  label: string;
  geoLabel: string;
  markets: string;
}> = [
  {
    id: "india",
    label: "India",
    geoLabel: "India",
    markets: "Madurai, Chennai, Bengaluru, Hyderabad, Mumbai and multi-city agencies",
  },
  {
    id: "apac",
    label: "APAC",
    geoLabel: "Asia-Pacific",
    markets:
      "Malaysia, Singapore, Australia and other APAC security / FM sites",
  },
  {
    id: "emea",
    label: "EMEA",
    geoLabel: "Europe, Middle East & Africa",
    markets: "UAE, Saudi Arabia, the UK and European campuses and industrial gates",
  },
  {
    id: "us",
    label: "US",
    geoLabel: "United States",
    markets: "US security agencies, offices, campuses and multi-state FM contracts",
  },
];

export const CAMPAIGN_SOLUTIONS: CampaignSolution[] = [
  {
    id: "face-attendance",
    label: "Face Biometric Attendance",
    productName: "CCTV / Mobile App Face Biometric Attendance System",
    platform: "CCTV / Mobile App",
    pillarSlug: "face-biometric-attendance",
    campaignPath: "/campaigns/face-biometric-attendance",
    packageHref: "/pricing",
    videoPath: "/campaigns/face-biometric-attendance-campaign.mp4",
    posterPath: "/campaigns/face-biometric-attendance-campaign-poster.jpg",
    hashtags: [
      "#SmartPatrol",
      "#CloudGen",
      "#FaceAttendance",
      "#BiometricAttendance",
      "#GeofenceAttendance",
      "#SecurityOperations",
    ],
    relatedSlugs: ["face-biometric-attendance", "qr-checkpoint-guard-tour"],
  },
  {
    id: "qr-patrol",
    label: "QR Checkpoint Patrol",
    productName: "Mobile App QR Code Checkpoint Scan Patrolling System",
    platform: "Mobile App",
    pillarSlug: "qr-checkpoint-guard-tour",
    campaignPath: "/campaigns/qr-checkpoint-patrol",
    packageHref: "/pricing",
    videoPath: "/campaigns/qr-checkpoint-patrol-campaign.mp4",
    posterPath: "/campaigns/qr-checkpoint-patrol-campaign-poster.jpg",
    hashtags: [
      "#SmartPatrol",
      "#CloudGen",
      "#QRCheckpoint",
      "#GuardTour",
      "#PatrolManagement",
      "#SecurityOperations",
    ],
    relatedSlugs: ["qr-checkpoint-guard-tour", "face-biometric-attendance"],
  },
  {
    id: "visitor",
    label: "QR Visitor Pass",
    productName: "Mobile App QR Code Visitor Pass Management System",
    platform: "Mobile App",
    pillarSlug: "visitor-management-system",
    campaignPath: "/campaigns/visitor-management",
    packageHref: "/pricing",
    videoPath: "/campaigns/visitor-management-animated-vo.mp4",
    posterPath: "/campaigns/visitor-management-animated-vo-poster.jpg",
    hashtags: [
      "#SmartPatrol",
      "#CloudGen",
      "#VisitorManagement",
      "#VisitorPass",
      "#GateSecurity",
      "#SecurityOperations",
    ],
    relatedSlugs: ["visitor-management-system", "vehicle-management-system"],
  },
  {
    id: "vehicle",
    label: "ANPR Vehicle / Boom Barrier",
    productName:
      "CCTV / Mobile App ANPR → Boom Barrier → Auto Gate Open & Closure Vehicle Management System",
    platform: "CCTV / Mobile App",
    pillarSlug: "vehicle-management-system",
    campaignPath: "/campaigns/anpr-boom-barrier",
    packageHref: "/pricing",
    videoPath: "/campaigns/anpr-boom-barrier-campaign.mp4",
    posterPath: "/campaigns/anpr-boom-barrier-campaign-poster.jpg",
    hashtags: [
      "#SmartPatrol",
      "#CloudGen",
      "#ANPR",
      "#BoomBarrier",
      "#VehicleManagement",
      "#CCTVAI",
      "#SecurityOperations",
    ],
    relatedSlugs: ["vehicle-management-system", "visitor-management-system"],
  },
];

/** ANPR daily video variants (same set as lib/anprCampaignDaily.ts). */
export const ANPR_DAILY_VIDEOS = [
  {
    visualId: "01-anpr-open-close",
    videoPath: "/campaigns/anpr-daily-videos/01-anpr-open-close.mp4",
    posterPath: "/campaigns/anpr-daily-videos/01-anpr-open-close-poster.jpg",
  },
  {
    visualId: "02-plate-match",
    videoPath: "/campaigns/anpr-daily-videos/02-plate-match.mp4",
    posterPath: "/campaigns/anpr-daily-videos/02-plate-match-poster.jpg",
  },
  {
    visualId: "03-daily-report",
    videoPath: "/campaigns/anpr-daily-videos/03-daily-report.mp4",
    posterPath: "/campaigns/anpr-daily-videos/03-daily-report-poster.jpg",
  },
  {
    visualId: "04-factory-campus",
    videoPath: "/campaigns/anpr-daily-videos/04-factory-campus.mp4",
    posterPath: "/campaigns/anpr-daily-videos/04-factory-campus-poster.jpg",
  },
  {
    visualId: "05-sos-lists",
    videoPath: "/campaigns/anpr-daily-videos/05-sos-lists.mp4",
    posterPath: "/campaigns/anpr-daily-videos/05-sos-lists-poster.jpg",
  },
  {
    visualId: "06-no-paper",
    videoPath: "/campaigns/anpr-daily-videos/06-no-paper.mp4",
    posterPath: "/campaigns/anpr-daily-videos/06-no-paper-poster.jpg",
  },
  {
    visualId: "07-overstay-alerts",
    videoPath: "/campaigns/anpr-daily-videos/07-overstay-alerts.mp4",
    posterPath: "/campaigns/anpr-daily-videos/07-overstay-alerts-poster.jpg",
  },
] as const;

export function dayOfYearUtc(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const now = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return Math.floor((now - start) / 86_400_000);
}

export function getCampaignSolution(id: CampaignSolutionId) {
  return CAMPAIGN_SOLUTIONS.find((s) => s.id === id)!;
}

export function getCampaignRegion(id: CampaignRegion) {
  return CAMPAIGN_REGIONS.find((r) => r.id === id)!;
}

/** Sequential solution for the day: Face → QR Patrol → Visitor → Vehicle → … */
export function solutionForDay(date = new Date()) {
  const idx = dayOfYearUtc(date) % CAMPAIGN_SOLUTIONS.length;
  return CAMPAIGN_SOLUTIONS[idx]!;
}

/** Region rotates every full solution cycle (every 4 days). */
export function regionForDay(date = new Date()) {
  const cycle = Math.floor(dayOfYearUtc(date) / CAMPAIGN_SOLUTIONS.length);
  const idx = cycle % CAMPAIGN_REGIONS.length;
  return CAMPAIGN_REGIONS[idx]!;
}

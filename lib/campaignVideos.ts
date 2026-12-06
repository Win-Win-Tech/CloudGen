import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export type VideoCampaignId =
  | "face-biometric-attendance"
  | "qr-checkpoint-patrol"
  | "visitor-management";

export type VideoCampaign = {
  id: VideoCampaignId;
  title: string;
  hook: string;
  body: string;
  /** Public path under /public */
  videoPath: string;
  posterPath: string;
  pagePath: string;
  hashtags: string[];
};

/**
 * Rotating SmartPatrol campaign videos for daily social auto-post.
 * Videos live in /public/campaigns and are served from the production site URL
 * so Meta can fetch them via file_url / video_url.
 */
export const VIDEO_CAMPAIGNS: VideoCampaign[] = [
  {
    id: "face-biometric-attendance",
    title: "Face Biometric Attendance",
    hook: "Know who is on duty — with face biometric attendance",
    body: "SmartPatrol face check-in with liveness checks replaces paper registers. Supervisors see who punched in, when, and where — on the Guards mobile app.",
    videoPath: "/campaigns/face-biometric-attendance-campaign.mp4",
    posterPath: "/campaigns/face-biometric-attendance-campaign-poster.jpg",
    pagePath: "/campaigns/face-biometric-attendance",
    hashtags: [
      "#SmartPatrol",
      "#FaceAttendance",
      "#CloudGen",
      "#SecurityOperations",
      "#India",
    ],
  },
  {
    id: "qr-checkpoint-patrol",
    title: "QR Checkpoint Patrol",
    hook: "Proof of every patrol round — QR checkpoint scans",
    body: "Guards walk the route and scan QR points on the Guards app. Time and location are logged automatically so clients get auditable guard-tour proof.",
    videoPath: "/campaigns/qr-checkpoint-patrol-campaign.mp4",
    posterPath: "/campaigns/qr-checkpoint-patrol-campaign-poster.jpg",
    pagePath: "/campaigns/qr-checkpoint-patrol",
    hashtags: [
      "#SmartPatrol",
      "#QRCheckpoint",
      "#GuardTour",
      "#CloudGen",
      "#India",
    ],
  },
  {
    id: "visitor-management",
    title: "Visitor Management",
    hook: "Digital visitor passes — host approval and a clear entry trail",
    body: "SmartPatrol Visitor replaces paper gate books with pre-registration, QR passes, host SOS alerts and checkout — one clear trail for every guest.",
    videoPath: "/campaigns/visitor-management-animated-vo.mp4",
    posterPath: "/campaigns/visitor-management-animated-vo-poster.jpg",
    pagePath: "/campaigns/visitor-management",
    hashtags: [
      "#SmartPatrol",
      "#VisitorManagement",
      "#CloudGen",
      "#SecurityOperations",
      "#India",
    ],
  },
];

function dayIndex(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const now = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return Math.floor((now - start) / 86_400_000);
}

export function getDailyVideoCampaign(date = new Date()): VideoCampaign {
  const idx = dayIndex(date) % VIDEO_CAMPAIGNS.length;
  return VIDEO_CAMPAIGNS[idx]!;
}

export function campaignVideoPublicUrl(campaign: VideoCampaign) {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || site.url).replace(/\/$/, "");
  return `${base}${campaign.videoPath}`;
}

export function campaignPagePublicUrl(campaign: VideoCampaign) {
  return absoluteUrl(campaign.pagePath);
}

export function campaignCaptions(campaign: VideoCampaign) {
  const pageUrl = campaignPagePublicUrl(campaign);
  const tags = campaign.hashtags.join(" ");
  const shortTags = campaign.hashtags.slice(0, 3).join(" ");

  const xFull = [
    campaign.hook,
    "",
    campaign.body,
    "",
    pageUrl,
    "",
    shortTags,
  ].join("\n");
  const xShort = `${campaign.hook}\n\n${pageUrl}\n\n${shortTags}`;
  const x = xFull.length <= 280 ? xFull : xShort.slice(0, 280);

  const facebook = [
    campaign.hook,
    "",
    campaign.body,
    "",
    `Watch the campaign: ${pageUrl}`,
    "",
    `Book a demo: ${absoluteUrl("/demo")}`,
    "",
    tags,
  ].join("\n");

  const instagram = [
    campaign.hook,
    "",
    campaign.body,
    "",
    "Save this if you run security or facility ops.",
    "",
    `Link in bio → ${pageUrl}`,
    "",
    tags,
  ].join("\n");

  return { x, facebook, instagram, pageUrl, tags };
}

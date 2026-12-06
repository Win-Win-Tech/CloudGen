import {
  campaignCaptions,
  campaignVideoPublicUrl,
  getDailyVideoCampaign,
  type VideoCampaign,
} from "@/lib/campaignVideos";
import { sql } from "@/lib/db";
import {
  publishFacebookVideo,
  publishInstagramReel,
  type MetaPublishResult,
} from "@/lib/socialPublishMeta";
import {
  publishXVideo,
  type XPublishResult,
} from "@/lib/socialPublishX";

export type SocialNetworkResult = MetaPublishResult | XPublishResult;

export type DailyVideoPublishReport = {
  dateKey: string;
  campaignId: string;
  campaignTitle: string;
  videoUrl: string;
  pageUrl: string;
  dryRun: boolean;
  results: SocialNetworkResult[];
};

async function alreadyPosted(
  dateKey: string,
  network: string,
  campaignId: string,
) {
  const rows = await sql<{ id: string }>(
    `SELECT id FROM social_posts
     WHERE date_key = $1 AND network = $2 AND campaign_id = $3 AND ok = true
     LIMIT 1`,
    [dateKey, network, campaignId],
  );
  return rows.length > 0;
}

async function recordPost(opts: {
  dateKey: string;
  network: string;
  campaignId: string;
  externalId?: string;
  ok: boolean;
  skipped?: boolean;
  detail?: string;
}) {
  await sql(
    `INSERT INTO social_posts
      (date_key, network, campaign_id, external_id, ok, skipped, detail)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      opts.dateKey,
      opts.network,
      opts.campaignId,
      opts.externalId ?? null,
      opts.ok,
      Boolean(opts.skipped),
      opts.detail ?? null,
    ],
  );
}

async function publishOne(
  network: "facebook" | "instagram" | "x",
  campaign: VideoCampaign,
  captions: ReturnType<typeof campaignCaptions>,
  dateKey: string,
  dryRun: boolean,
): Promise<SocialNetworkResult> {
  if (!dryRun && (await alreadyPosted(dateKey, network, campaign.id))) {
    return {
      network,
      ok: true,
      skipped: true,
      reason: "Already posted successfully today for this campaign",
    };
  }

  let result: SocialNetworkResult;
  if (network === "facebook") {
    result = await publishFacebookVideo({
      campaign,
      caption: captions.facebook,
      dryRun,
    });
  } else if (network === "instagram") {
    result = await publishInstagramReel({
      campaign,
      caption: captions.instagram,
      dryRun,
    });
  } else {
    result = await publishXVideo({
      campaign,
      caption: captions.x,
      dryRun,
    });
  }

  if (!dryRun) {
    await recordPost({
      dateKey,
      network,
      campaignId: campaign.id,
      externalId: result.id,
      ok: result.ok,
      skipped: result.skipped,
      detail: result.error || result.reason,
    }).catch(() => {
      // Logging failure should not fail the cron response.
    });
  }

  return result;
}

/**
 * Rotate daily campaign video and auto-post to Facebook, Instagram, and X
 * when credentials are present. Missing credentials → skipped (still emailed).
 */
export async function runDailyVideoSocialPublish(opts?: {
  date?: Date;
  dryRun?: boolean;
}): Promise<DailyVideoPublishReport> {
  const date = opts?.date ?? new Date();
  const dryRun = Boolean(opts?.dryRun);
  const campaign = getDailyVideoCampaign(date);
  const captions = campaignCaptions(campaign);
  const dateKey = date.toISOString().slice(0, 10);
  const videoUrl = campaignVideoPublicUrl(campaign);

  const results: SocialNetworkResult[] = [];
  // Sequential: Instagram polling + X upload can be heavy; avoid parallel rate-limit spikes.
  results.push(
    await publishOne("facebook", campaign, captions, dateKey, dryRun),
  );
  results.push(
    await publishOne("instagram", campaign, captions, dateKey, dryRun),
  );
  results.push(await publishOne("x", campaign, captions, dateKey, dryRun));

  return {
    dateKey,
    campaignId: campaign.id,
    campaignTitle: campaign.title,
    videoUrl,
    pageUrl: captions.pageUrl,
    dryRun,
    results,
  };
}

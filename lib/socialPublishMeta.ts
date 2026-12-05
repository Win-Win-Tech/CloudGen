import {
  campaignVideoPublicUrl,
  type VideoCampaign,
} from "@/lib/campaignVideos";

const GRAPH = "https://graph.facebook.com/v21.0";

export type MetaPublishResult = {
  network: "facebook" | "instagram";
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  id?: string;
  error?: string;
};

function metaConfigured() {
  return Boolean(
    process.env.META_PAGE_ID?.trim() &&
      process.env.META_PAGE_ACCESS_TOKEN?.trim(),
  );
}

function igConfigured() {
  return Boolean(
    metaConfigured() && process.env.META_IG_USER_ID?.trim(),
  );
}

async function graphPost(
  path: string,
  params: Record<string, string>,
): Promise<Record<string, unknown>> {
  const token = process.env.META_PAGE_ACCESS_TOKEN!.trim();
  const url = new URL(`${GRAPH}${path}`);
  url.searchParams.set("access_token", token);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url, { method: "POST" });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok || data.error) {
    const err = data.error as { message?: string } | undefined;
    throw new Error(err?.message || `Meta Graph error ${res.status}`);
  }
  return data;
}

async function graphGet(
  path: string,
  params: Record<string, string> = {},
): Promise<Record<string, unknown>> {
  const token = process.env.META_PAGE_ACCESS_TOKEN!.trim();
  const url = new URL(`${GRAPH}${path}`);
  url.searchParams.set("access_token", token);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url);
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok || data.error) {
    const err = data.error as { message?: string } | undefined;
    throw new Error(err?.message || `Meta Graph error ${res.status}`);
  }
  return data;
}

/** Publish campaign video to the Facebook Page (Meta fetches public file_url). */
export async function publishFacebookVideo(opts: {
  campaign: VideoCampaign;
  caption: string;
  dryRun?: boolean;
}): Promise<MetaPublishResult> {
  if (!metaConfigured()) {
    return {
      network: "facebook",
      ok: false,
      skipped: true,
      reason: "META_PAGE_ID / META_PAGE_ACCESS_TOKEN not set",
    };
  }
  if (opts.dryRun) {
    return {
      network: "facebook",
      ok: true,
      skipped: true,
      reason: "dryRun — would publish Facebook Page video",
    };
  }

  try {
    const pageId = process.env.META_PAGE_ID!.trim();
    const fileUrl = campaignVideoPublicUrl(opts.campaign);
    const data = await graphPost(`/${pageId}/videos`, {
      file_url: fileUrl,
      title: opts.campaign.title,
      description: opts.caption,
      published: "true",
    });
    return {
      network: "facebook",
      ok: true,
      id: String(data.id ?? ""),
    };
  } catch (err) {
    return {
      network: "facebook",
      ok: false,
      error: err instanceof Error ? err.message : "Facebook publish failed",
    };
  }
}

/**
 * Publish as Instagram Reel.
 * Requires IG professional account linked to the Page + reels permissions.
 */
export async function publishInstagramReel(opts: {
  campaign: VideoCampaign;
  caption: string;
  dryRun?: boolean;
}): Promise<MetaPublishResult> {
  if (!igConfigured()) {
    return {
      network: "instagram",
      ok: false,
      skipped: true,
      reason:
        "META_IG_USER_ID (and Page token) not set — Instagram auto-post skipped",
    };
  }
  if (opts.dryRun) {
    return {
      network: "instagram",
      ok: true,
      skipped: true,
      reason: "dryRun — would publish Instagram Reel",
    };
  }

  const igUserId = process.env.META_IG_USER_ID!.trim();
  const videoUrl = campaignVideoPublicUrl(opts.campaign);

  try {
    const container = await graphPost(`/${igUserId}/media`, {
      media_type: "REELS",
      video_url: videoUrl,
      caption: opts.caption,
      share_to_feed: "true",
    });
    const creationId = String(container.id ?? "");
    if (!creationId) {
      throw new Error("Instagram media container missing id");
    }

    // Poll until Meta finishes processing the video (keep under serverless budget).
    const deadline = Date.now() + 45_000;
    let status = "IN_PROGRESS";
    while (Date.now() < deadline) {
      const st = await graphGet(`/${creationId}`, {
        fields: "status_code",
      });
      status = String(st.status_code ?? "");
      if (status === "FINISHED") break;
      if (status === "ERROR" || status === "EXPIRED") {
        throw new Error(`Instagram container status ${status}`);
      }
      await new Promise((r) => setTimeout(r, 2500));
    }
    if (status !== "FINISHED") {
      throw new Error(`Instagram container not ready (last=${status})`);
    }

    const published = await graphPost(`/${igUserId}/media_publish`, {
      creation_id: creationId,
    });
    return {
      network: "instagram",
      ok: true,
      id: String(published.id ?? creationId),
    };
  } catch (err) {
    return {
      network: "instagram",
      ok: false,
      error: err instanceof Error ? err.message : "Instagram publish failed",
    };
  }
}

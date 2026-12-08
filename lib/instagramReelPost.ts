/**
 * Publish a Reel to the CloudGen Instagram professional account.
 *
 * Requires an IG Business/Creator account linked to the Facebook Page, plus:
 *   META_IG_USER_ID
 *   META_PAGE_ACCESS_TOKEN  (Page token with instagram_content_publish)
 *
 * Flow: create REELS container → poll status → media_publish.
 */

const GRAPH = "https://graph.facebook.com/v21.0";

export type InstagramPostResult = {
  configured: boolean;
  posted: boolean;
  skipped?: boolean;
  mediaId?: string;
  url?: string;
  error?: string;
  kind?: "reel";
};

export function instagramReelConfigured() {
  return Boolean(
    process.env.META_IG_USER_ID?.trim() &&
      process.env.META_PAGE_ACCESS_TOKEN?.trim(),
  );
}

async function graphPost(
  path: string,
  params: Record<string, string>,
): Promise<Record<string, unknown>> {
  const token = process.env.META_PAGE_ACCESS_TOKEN!.trim();
  const url = new URL(`${GRAPH}/${path.replace(/^\//, "")}`);
  url.searchParams.set("access_token", token);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), {
    method: "POST",
    signal: AbortSignal.timeout(55_000),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.error) {
    const err = data.error as { message?: string } | undefined;
    throw new Error(err?.message || `Instagram Graph error ${res.status}`);
  }
  return data;
}

async function graphGet(
  path: string,
  params: Record<string, string> = {},
): Promise<Record<string, unknown>> {
  const token = process.env.META_PAGE_ACCESS_TOKEN!.trim();
  const url = new URL(`${GRAPH}/${path.replace(/^\//, "")}`);
  url.searchParams.set("access_token", token);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.error) {
    const err = data.error as { message?: string } | undefined;
    throw new Error(err?.message || `Instagram Graph error ${res.status}`);
  }
  return data;
}

/**
 * Publish today's campaign MP4 as an Instagram Reel.
 * Meta fetches `videoUrl` from the public production site.
 */
export async function postReelToInstagram(opts: {
  caption: string;
  videoUrl: string;
}): Promise<InstagramPostResult> {
  if (!instagramReelConfigured()) {
    return {
      configured: false,
      posted: false,
      skipped: true,
      error:
        "META_IG_USER_ID / META_PAGE_ACCESS_TOKEN not set — Instagram auto-post skipped",
    };
  }

  const igUserId = process.env.META_IG_USER_ID!.trim();

  try {
    const container = await graphPost(`/${igUserId}/media`, {
      media_type: "REELS",
      video_url: opts.videoUrl,
      caption: opts.caption.slice(0, 2200),
      share_to_feed: "true",
    });
    const creationId = String(container.id ?? "");
    if (!creationId) {
      throw new Error("Instagram media container missing id");
    }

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
    const mediaId = String(published.id ?? creationId);

    return {
      configured: true,
      posted: true,
      mediaId,
      url: `https://www.instagram.com/reel/${mediaId}/`,
      kind: "reel",
    };
  } catch (err) {
    return {
      configured: true,
      posted: false,
      kind: "reel",
      error: err instanceof Error ? err.message : "Instagram Reel publish failed",
    };
  }
}

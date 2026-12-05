import { createHmac, randomBytes } from "node:crypto";
import {
  campaignVideoPublicUrl,
  type VideoCampaign,
} from "@/lib/campaignVideos";

export type XPublishResult = {
  network: "x";
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  id?: string;
  error?: string;
};

function xConfigured() {
  return Boolean(
    process.env.X_API_KEY?.trim() &&
      process.env.X_API_SECRET?.trim() &&
      process.env.X_ACCESS_TOKEN?.trim() &&
      process.env.X_ACCESS_TOKEN_SECRET?.trim(),
  );
}

function percentEncode(value: string) {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function oauthHeader(
  method: string,
  url: string,
  extraParams: Record<string, string> = {},
) {
  const consumerKey = process.env.X_API_KEY!.trim();
  const consumerSecret = process.env.X_API_SECRET!.trim();
  const token = process.env.X_ACCESS_TOKEN!.trim();
  const tokenSecret = process.env.X_ACCESS_TOKEN_SECRET!.trim();

  const oauth: Record<string, string> = {
    oauth_consumer_key: consumerKey,
    oauth_nonce: randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_token: token,
    oauth_version: "1.0",
  };

  const all: Record<string, string> = { ...oauth, ...extraParams };
  const paramString = Object.keys(all)
    .sort()
    .map((k) => `${percentEncode(k)}=${percentEncode(all[k]!)}`)
    .join("&");

  const base = [
    method.toUpperCase(),
    percentEncode(url),
    percentEncode(paramString),
  ].join("&");

  const signingKey = `${percentEncode(consumerSecret)}&${percentEncode(tokenSecret)}`;
  const signature = createHmac("sha1", signingKey)
    .update(base)
    .digest("base64");
  oauth.oauth_signature = signature;

  const header =
    "OAuth " +
    Object.keys(oauth)
      .sort()
      .map((k) => `${percentEncode(k)}="${percentEncode(oauth[k]!)}"`)
      .join(", ");

  return header;
}

async function uploadVideoToX(videoUrl: string): Promise<string> {
  const res = await fetch(videoUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch campaign video (${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const totalBytes = buf.byteLength;
  if (totalBytes < 1) throw new Error("Campaign video is empty");

  const initUrl = "https://upload.twitter.com/1.1/media/upload.json";
  const initAuth = oauthHeader("POST", initUrl, {
    command: "INIT",
    media_type: "video/mp4",
    total_bytes: String(totalBytes),
    media_category: "tweet_video",
  });
  const initBody = new URLSearchParams({
    command: "INIT",
    media_type: "video/mp4",
    total_bytes: String(totalBytes),
    media_category: "tweet_video",
  });
  const initRes = await fetch(initUrl, {
    method: "POST",
    headers: {
      Authorization: initAuth,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: initBody,
  });
  const initJson = (await initRes.json()) as {
    media_id_string?: string;
    errors?: { message?: string }[];
  };
  if (!initRes.ok || !initJson.media_id_string) {
    throw new Error(
      initJson.errors?.[0]?.message || `X media INIT failed (${initRes.status})`,
    );
  }
  const mediaId = initJson.media_id_string;

  const chunkSize = 4 * 1024 * 1024;
  let segment = 0;
  for (let offset = 0; offset < totalBytes; offset += chunkSize) {
    const chunk = buf.subarray(offset, Math.min(offset + chunkSize, totalBytes));
    const form = new FormData();
    form.set("command", "APPEND");
    form.set("media_id", mediaId);
    form.set("segment_index", String(segment));
    form.set(
      "media",
      new Blob([new Uint8Array(chunk)], {
        type: "application/octet-stream",
      }),
      "chunk.mp4",
    );
    const appendAuth = oauthHeader("POST", initUrl);
    const appendRes = await fetch(initUrl, {
      method: "POST",
      headers: { Authorization: appendAuth },
      body: form,
    });
    if (!appendRes.ok) {
      const text = await appendRes.text();
      throw new Error(`X media APPEND failed (${appendRes.status}): ${text}`);
    }
    segment += 1;
  }

  const finAuth = oauthHeader("POST", initUrl, {
    command: "FINALIZE",
    media_id: mediaId,
  });
  const finBody = new URLSearchParams({
    command: "FINALIZE",
    media_id: mediaId,
  });
  const finRes = await fetch(initUrl, {
    method: "POST",
    headers: {
      Authorization: finAuth,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: finBody,
  });
  const finJson = (await finRes.json()) as {
    processing_info?: { state?: string; check_after_secs?: number };
    errors?: { message?: string }[];
  };
  if (!finRes.ok) {
    throw new Error(
      finJson.errors?.[0]?.message || `X media FINALIZE failed (${finRes.status})`,
    );
  }

  const deadline = Date.now() + 45_000;
  let state = finJson.processing_info?.state || "succeeded";
  let wait = (finJson.processing_info?.check_after_secs || 2) * 1000;
  while (state === "pending" || state === "in_progress") {
    if (Date.now() > deadline) {
      throw new Error("X media processing timed out");
    }
    await new Promise((r) => setTimeout(r, wait));
    const statusUrl = `${initUrl}?command=STATUS&media_id=${mediaId}`;
    const statusAuth = oauthHeader("GET", initUrl, {
      command: "STATUS",
      media_id: mediaId,
    });
    const stRes = await fetch(statusUrl, {
      headers: { Authorization: statusAuth },
    });
    const stJson = (await stRes.json()) as {
      processing_info?: {
        state?: string;
        check_after_secs?: number;
        error?: { message?: string };
      };
    };
    state = stJson.processing_info?.state || "succeeded";
    wait = (stJson.processing_info?.check_after_secs || 2) * 1000;
    if (state === "failed") {
      throw new Error(
        stJson.processing_info?.error?.message || "X media processing failed",
      );
    }
  }

  return mediaId;
}

async function createTweet(text: string, mediaId: string): Promise<string> {
  const url = "https://api.twitter.com/2/tweets";
  const body = JSON.stringify({
    text,
    media: { media_ids: [mediaId] },
  });
  const auth = oauthHeader("POST", url);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: auth,
      "Content-Type": "application/json",
    },
    body,
  });
  const json = (await res.json()) as {
    data?: { id?: string };
    errors?: { detail?: string; title?: string }[];
    detail?: string;
  };
  if (!res.ok || !json.data?.id) {
    throw new Error(
      json.errors?.[0]?.detail ||
        json.errors?.[0]?.title ||
        json.detail ||
        `X tweet failed (${res.status})`,
    );
  }
  return json.data.id;
}

/** Upload campaign video and post to X. Falls back to link-only tweet on media failure. */
export async function publishXVideo(opts: {
  campaign: VideoCampaign;
  caption: string;
  dryRun?: boolean;
  allowLinkFallback?: boolean;
}): Promise<XPublishResult> {
  if (!xConfigured()) {
    return {
      network: "x",
      ok: false,
      skipped: true,
      reason:
        "X_API_KEY / X_API_SECRET / X_ACCESS_TOKEN / X_ACCESS_TOKEN_SECRET not set",
    };
  }
  if (opts.dryRun) {
    return {
      network: "x",
      ok: true,
      skipped: true,
      reason: "dryRun — would publish X video post",
    };
  }

  const videoUrl = campaignVideoPublicUrl(opts.campaign);
  const text = opts.caption.slice(0, 280);

  try {
    const mediaId = await uploadVideoToX(videoUrl);
    const id = await createTweet(text, mediaId);
    return { network: "x", ok: true, id };
  } catch (err) {
    const message = err instanceof Error ? err.message : "X publish failed";
    if (opts.allowLinkFallback !== false) {
      try {
        const url = "https://api.twitter.com/2/tweets";
        const body = JSON.stringify({ text });
        const auth = oauthHeader("POST", url);
        const res = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: auth,
            "Content-Type": "application/json",
          },
          body,
        });
        const json = (await res.json()) as {
          data?: { id?: string };
          errors?: { detail?: string }[];
        };
        if (res.ok && json.data?.id) {
          return {
            network: "x",
            ok: true,
            id: json.data.id,
            reason: `Video upload failed (${message}); posted link text instead`,
          };
        }
      } catch {
        // fall through
      }
    }
    return { network: "x", ok: false, error: message };
  }
}

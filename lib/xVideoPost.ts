/**
 * Post a video tweet to X (Twitter) via OAuth 1.0a.
 *
 * Chunked media upload (INIT / APPEND / FINALIZE / STATUS) then tweets with
 * media_ids. Falls back to a text+link tweet if video upload fails.
 *
 * Env:
 *   X_API_KEY
 *   X_API_SECRET
 *   X_ACCESS_TOKEN
 *   X_ACCESS_TOKEN_SECRET
 */

import { createHmac, randomBytes } from "node:crypto";

export type XPostResult = {
  configured: boolean;
  posted: boolean;
  skipped?: boolean;
  tweetId?: string;
  url?: string;
  error?: string;
  /** video | link */
  kind?: "video" | "link";
};

export function xPostConfigured() {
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

  return (
    "OAuth " +
    Object.keys(oauth)
      .sort()
      .map((k) => `${percentEncode(k)}="${percentEncode(oauth[k]!)}"`)
      .join(", ")
  );
}

async function fetchVideoBytes(videoUrl: string): Promise<Buffer> {
  const res = await fetch(videoUrl, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`Could not download campaign video (${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength < 1000) {
    throw new Error("Downloaded campaign video looks empty");
  }
  return buf;
}

async function uploadVideoToX(videoUrl: string): Promise<string> {
  const buf = await fetchVideoBytes(videoUrl);
  const totalBytes = buf.byteLength;
  const initUrl = "https://upload.twitter.com/1.1/media/upload.json";

  const initAuth = oauthHeader("POST", initUrl, {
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
    body: new URLSearchParams({
      command: "INIT",
      media_type: "video/mp4",
      total_bytes: String(totalBytes),
      media_category: "tweet_video",
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const initJson = (await initRes.json()) as {
    media_id_string?: string;
    errors?: { message?: string }[];
  };
  if (!initRes.ok || !initJson.media_id_string) {
    throw new Error(
      initJson.errors?.[0]?.message ||
        `X media INIT failed (${initRes.status})`,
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
      signal: AbortSignal.timeout(55_000),
    });
    if (!appendRes.ok) {
      const text = await appendRes.text().catch(() => "");
      throw new Error(
        `X media APPEND failed (${appendRes.status}): ${text.slice(0, 200)}`,
      );
    }
    segment += 1;
  }

  const finAuth = oauthHeader("POST", initUrl, {
    command: "FINALIZE",
    media_id: mediaId,
  });
  const finRes = await fetch(initUrl, {
    method: "POST",
    headers: {
      Authorization: finAuth,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      command: "FINALIZE",
      media_id: mediaId,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const finJson = (await finRes.json()) as {
    processing_info?: { state?: string; check_after_secs?: number };
    errors?: { message?: string }[];
  };
  if (!finRes.ok) {
    throw new Error(
      finJson.errors?.[0]?.message ||
        `X media FINALIZE failed (${finRes.status})`,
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
    const statusAuth = oauthHeader("GET", initUrl, {
      command: "STATUS",
      media_id: mediaId,
    });
    const stRes = await fetch(
      `${initUrl}?command=STATUS&media_id=${encodeURIComponent(mediaId)}`,
      {
        headers: { Authorization: statusAuth },
        signal: AbortSignal.timeout(15_000),
      },
    );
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

async function createTweet(text: string, mediaId?: string): Promise<string> {
  const url = "https://api.twitter.com/2/tweets";
  const payload: { text: string; media?: { media_ids: string[] } } = {
    text: text.slice(0, 280),
  };
  if (mediaId) {
    payload.media = { media_ids: [mediaId] };
  }
  const auth = oauthHeader("POST", url);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: auth,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20_000),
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

/**
 * Upload today's campaign MP4 and tweet it. Falls back to a link-only tweet
 * if media upload/processing fails.
 */
export async function postVideoToX(opts: {
  text: string;
  videoUrl: string;
  allowLinkFallback?: boolean;
}): Promise<XPostResult> {
  if (!xPostConfigured()) {
    return {
      configured: false,
      posted: false,
      skipped: true,
      error:
        "X_API_KEY / X_API_SECRET / X_ACCESS_TOKEN / X_ACCESS_TOKEN_SECRET not set",
    };
  }

  const text = opts.text.slice(0, 280);

  try {
    const mediaId = await uploadVideoToX(opts.videoUrl);
    const tweetId = await createTweet(text, mediaId);
    return {
      configured: true,
      posted: true,
      tweetId,
      url: `https://x.com/i/status/${tweetId}`,
      kind: "video",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "X publish failed";
    if (opts.allowLinkFallback === false) {
      return { configured: true, posted: false, error: message };
    }
    try {
      const tweetId = await createTweet(text);
      return {
        configured: true,
        posted: true,
        tweetId,
        url: `https://x.com/i/status/${tweetId}`,
        kind: "link",
        error: `Video failed (${message}); posted text fallback`,
      };
    } catch (fallbackErr) {
      return {
        configured: true,
        posted: false,
        error:
          fallbackErr instanceof Error
            ? `Video failed (${message}); text also failed (${fallbackErr.message})`
            : message,
      };
    }
  }
}

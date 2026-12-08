/**
 * Upload a video to the CloudGen YouTube channel via YouTube Data API v3.
 *
 * Requires a Google OAuth client + refresh token with scope:
 *   https://www.googleapis.com/auth/youtube.upload
 *
 * Env:
 *   YOUTUBE_CLIENT_ID
 *   YOUTUBE_CLIENT_SECRET
 *   YOUTUBE_REFRESH_TOKEN
 *   YOUTUBE_PRIVACY_STATUS  (optional: public | unlisted | private; default public)
 */

import { OAuth2Client } from "google-auth-library";

export type YouTubeUploadResult = {
  configured: boolean;
  posted: boolean;
  skipped?: boolean;
  videoId?: string;
  url?: string;
  error?: string;
};

const YOUTUBE_UPLOAD_SCOPE =
  "https://www.googleapis.com/auth/youtube.upload";

export function youtubeUploadConfigured() {
  return Boolean(
    process.env.YOUTUBE_CLIENT_ID?.trim() &&
      process.env.YOUTUBE_CLIENT_SECRET?.trim() &&
      process.env.YOUTUBE_REFRESH_TOKEN?.trim(),
  );
}

function privacyStatus(): "public" | "unlisted" | "private" {
  const raw = (process.env.YOUTUBE_PRIVACY_STATUS || "public").trim().toLowerCase();
  if (raw === "unlisted" || raw === "private" || raw === "public") return raw;
  return "public";
}

async function getAccessToken(): Promise<string> {
  const client = new OAuth2Client(
    process.env.YOUTUBE_CLIENT_ID!.trim(),
    process.env.YOUTUBE_CLIENT_SECRET!.trim(),
  );
  client.setCredentials({
    refresh_token: process.env.YOUTUBE_REFRESH_TOKEN!.trim(),
  });
  const tokenRes = await client.getAccessToken();
  const token = typeof tokenRes === "string" ? tokenRes : tokenRes?.token;
  if (!token) {
    throw new Error("Could not refresh YouTube access token");
  }
  return token;
}

async function fetchVideoBytes(videoUrl: string): Promise<Uint8Array> {
  const res = await fetch(videoUrl, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`Could not download campaign video (${res.status})`);
  }
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.byteLength < 1000) {
    throw new Error("Downloaded campaign video looks empty");
  }
  return buf;
}

/**
 * Resumable upload of an MP4 to YouTube (fetches bytes from a public URL first).
 */
export async function uploadVideoToYouTube(opts: {
  title: string;
  description: string;
  /** Absolute https URL of the MP4 on the production site */
  videoUrl: string;
  tags?: string[];
}): Promise<YouTubeUploadResult> {
  if (!youtubeUploadConfigured()) {
    return {
      configured: false,
      posted: false,
      skipped: true,
      error:
        "YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET / YOUTUBE_REFRESH_TOKEN not set",
    };
  }

  try {
    const [accessToken, videoBytes] = await Promise.all([
      getAccessToken(),
      fetchVideoBytes(opts.videoUrl),
    ]);

    const metadata = {
      snippet: {
        title: opts.title.slice(0, 100),
        description: opts.description.slice(0, 5000),
        tags: (opts.tags || []).slice(0, 15),
        categoryId: "28", // Science & Technology
      },
      status: {
        privacyStatus: privacyStatus(),
        selfDeclaredMadeForKids: false,
      },
    };

    const initRes = await fetch(
      "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Length": String(videoBytes.byteLength),
          "X-Upload-Content-Type": "video/mp4",
        },
        body: JSON.stringify(metadata),
        signal: AbortSignal.timeout(20_000),
      },
    );

    if (!initRes.ok) {
      const errText = await initRes.text().catch(() => "");
      throw new Error(
        `YouTube resumable init failed (${initRes.status}): ${errText.slice(0, 300)}`,
      );
    }

    const uploadUrl = initRes.headers.get("location");
    if (!uploadUrl) {
      throw new Error("YouTube resumable upload URL missing");
    }

    const uploadRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "video/mp4",
        "Content-Length": String(videoBytes.byteLength),
      },
      // Node fetch accepts Buffer; keep Uint8Array compatible via Buffer wrap.
      body: Buffer.from(videoBytes),
      signal: AbortSignal.timeout(55_000),
    });

    const json = (await uploadRes.json().catch(() => ({}))) as {
      id?: string;
      error?: { message?: string };
    };

    if (!uploadRes.ok || !json.id) {
      throw new Error(
        json.error?.message ||
          `YouTube upload failed (HTTP ${uploadRes.status})`,
      );
    }

    return {
      configured: true,
      posted: true,
      videoId: json.id,
      url: `https://www.youtube.com/watch?v=${json.id}`,
    };
  } catch (err) {
    let message = err instanceof Error ? err.message : "YouTube upload failed";
    if (/invalid_grant/i.test(message)) {
      message = `${message} — re-run scripts/mint-youtube-refresh-token.mjs, update YOUTUBE_REFRESH_TOKEN in Vercel, redeploy (Testing apps expire refresh tokens ~every 7 days)`;
    }
    return {
      configured: true,
      posted: false,
      error: message,
    };
  }
}

/** Scope string for documenting OAuth consent / token minting. */
export const YOUTUBE_OAUTH_SCOPE = YOUTUBE_UPLOAD_SCOPE;

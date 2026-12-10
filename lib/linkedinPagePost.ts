/**
 * Post today's campaign video to the CloudGen LinkedIn Company Page.
 *
 * Uses LinkedIn Videos API (multipart upload) + Posts API as the organization.
 * Requires Community Management API access with w_organization_social, and a
 * member token for an admin / content admin of the page.
 *
 * Env:
 *   LINKEDIN_ORGANIZATION_ID   (e.g. 99160431)
 *   LINKEDIN_ACCESS_TOKEN      (optional if refresh trio is set)
 *   LINKEDIN_CLIENT_ID         (for refresh)
 *   LINKEDIN_CLIENT_SECRET     (for refresh)
 *   LINKEDIN_REFRESH_TOKEN     (for refresh; ~1 year when MDP-approved)
 */

export type LinkedInPostResult = {
  configured: boolean;
  posted: boolean;
  skipped?: boolean;
  postId?: string;
  videoUrn?: string;
  url?: string;
  error?: string;
  /** video | text */
  kind?: "video" | "text";
};

const LINKEDIN_API = "https://api.linkedin.com";
/** Marketing / Community Management version month (YYYYMM). */
const LINKEDIN_VERSION = "202511";

export function linkedInPageConfigured() {
  const org = process.env.LINKEDIN_ORGANIZATION_ID?.trim();
  if (!org) return false;
  if (process.env.LINKEDIN_ACCESS_TOKEN?.trim()) return true;
  return Boolean(
    process.env.LINKEDIN_CLIENT_ID?.trim() &&
      process.env.LINKEDIN_CLIENT_SECRET?.trim() &&
      process.env.LINKEDIN_REFRESH_TOKEN?.trim(),
  );
}

function organizationUrn() {
  const id = process.env.LINKEDIN_ORGANIZATION_ID!.trim().replace(
    /^urn:li:organization:/,
    "",
  );
  return `urn:li:organization:${id}`;
}

function linkedInHeaders(accessToken: string, extra: Record<string, string> = {}) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Linkedin-Version": LINKEDIN_VERSION,
    "X-Restli-Protocol-Version": "2.0.0",
    ...extra,
  };
}

function annotateLinkedInError(message: string) {
  if (/expired|invalid.?token|REVOKED_ACCESS_TOKEN|401/i.test(message)) {
    return `${message} — re-run scripts/mint-linkedin-token.mjs, update LINKEDIN_ACCESS_TOKEN / LINKEDIN_REFRESH_TOKEN in Vercel, redeploy`;
  }
  if (/forbidden|403|ACCESS_DENIED|not authorized/i.test(message)) {
    return `${message} — confirm Community Management API access, w_organization_social scope, and that the token member is an admin of org ${process.env.LINKEDIN_ORGANIZATION_ID || "?"}`;
  }
  return message;
}

async function getAccessToken(): Promise<string> {
  const direct = process.env.LINKEDIN_ACCESS_TOKEN?.trim();
  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  const refreshToken = process.env.LINKEDIN_REFRESH_TOKEN?.trim();

  if (clientId && clientSecret && refreshToken) {
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    });
    const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(20_000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };
    if (res.ok && json.access_token) {
      return json.access_token;
    }
    // Fall through to static token if refresh failed but one is configured.
    if (!direct) {
      throw new Error(
        json.error_description ||
          json.error ||
          `LinkedIn token refresh failed (HTTP ${res.status})`,
      );
    }
  }

  if (direct) return direct;
  throw new Error(
    "LINKEDIN_ACCESS_TOKEN or LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET / LINKEDIN_REFRESH_TOKEN not set",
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

function stripEtag(raw: string | null) {
  if (!raw) return "";
  return raw.trim().replace(/^W\//, "").replaceAll('"', "");
}

type UploadInstruction = {
  uploadUrl: string;
  firstByte: number;
  lastByte: number;
};

async function uploadVideoAsset(
  accessToken: string,
  ownerUrn: string,
  videoBytes: Buffer,
): Promise<string> {
  const initRes = await fetch(
    `${LINKEDIN_API}/rest/videos?action=initializeUpload`,
    {
      method: "POST",
      headers: linkedInHeaders(accessToken, {
        "Content-Type": "application/json",
      }),
      body: JSON.stringify({
        initializeUploadRequest: {
          owner: ownerUrn,
          fileSizeBytes: videoBytes.byteLength,
          uploadCaptions: false,
          uploadThumbnail: false,
        },
      }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  const initJson = (await initRes.json().catch(() => ({}))) as {
    value?: {
      video?: string;
      uploadToken?: string;
      uploadInstructions?: UploadInstruction[];
    };
    message?: string;
    error?: string;
    error_description?: string;
  };
  if (!initRes.ok || !initJson.value?.video || !initJson.value.uploadInstructions?.length) {
    throw new Error(
      initJson.message ||
        initJson.error_description ||
        initJson.error ||
        `LinkedIn video initializeUpload failed (HTTP ${initRes.status})`,
    );
  }

  const videoUrn = initJson.value.video;
  const uploadToken = initJson.value.uploadToken || "";
  const uploadedPartIds: string[] = [];

  for (const part of initJson.value.uploadInstructions) {
    const chunk = videoBytes.subarray(part.firstByte, part.lastByte + 1);
    const putRes = await fetch(part.uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": "application/octet-stream",
      },
      body: new Uint8Array(chunk),
      signal: AbortSignal.timeout(55_000),
    });
    if (!putRes.ok) {
      const text = await putRes.text().catch(() => "");
      throw new Error(
        `LinkedIn video part upload failed (HTTP ${putRes.status}): ${text.slice(0, 200)}`,
      );
    }
    const etag = stripEtag(putRes.headers.get("etag"));
    if (!etag) {
      throw new Error("LinkedIn video upload missing ETag");
    }
    uploadedPartIds.push(etag);
  }

  const finRes = await fetch(
    `${LINKEDIN_API}/rest/videos?action=finalizeUpload`,
    {
      method: "POST",
      headers: linkedInHeaders(accessToken, {
        "Content-Type": "application/json",
      }),
      body: JSON.stringify({
        finalizeUploadRequest: {
          video: videoUrn,
          uploadToken,
          uploadedPartIds,
        },
      }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!finRes.ok) {
    const text = await finRes.text().catch(() => "");
    throw new Error(
      `LinkedIn video finalizeUpload failed (HTTP ${finRes.status}): ${text.slice(0, 300)}`,
    );
  }

  await waitForVideoAvailable(accessToken, videoUrn);
  return videoUrn;
}

async function waitForVideoAvailable(accessToken: string, videoUrn: string) {
  const deadline = Date.now() + 35_000;
  let waitMs = 1500;
  while (Date.now() < deadline) {
    const encoded = encodeURIComponent(videoUrn);
    const res = await fetch(`${LINKEDIN_API}/rest/videos/${encoded}`, {
      headers: linkedInHeaders(accessToken),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      status?: string;
      processingFailureReason?: string;
      message?: string;
    };
    if (res.ok) {
      if (json.status === "AVAILABLE") return;
      if (json.status === "PROCESSING_FAILED") {
        throw new Error(
          json.processingFailureReason ||
            "LinkedIn video processing failed",
        );
      }
    }
    await new Promise((r) => setTimeout(r, waitMs));
    waitMs = Math.min(waitMs + 500, 4000);
  }
  // Soft continue — Posts API often accepts PROCESSING videos for feed shares.
}

async function createOrganizationPost(
  accessToken: string,
  ownerUrn: string,
  commentary: string,
  media?: { id: string; title: string },
): Promise<string> {
  const payload: Record<string, unknown> = {
    author: ownerUrn,
    commentary: commentary.slice(0, 3000),
    visibility: "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  };
  if (media) {
    payload.content = {
      media: {
        title: media.title.slice(0, 200),
        id: media.id,
      },
    };
  }

  const res = await fetch(`${LINKEDIN_API}/rest/posts`, {
    method: "POST",
    headers: linkedInHeaders(accessToken, {
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
  });

  const postId =
    res.headers.get("x-restli-id") ||
    res.headers.get("x-linkedin-id") ||
    undefined;

  if (!res.ok || !postId) {
    const text = await res.text().catch(() => "");
    let message = text.slice(0, 400);
    try {
      const json = JSON.parse(text) as { message?: string };
      if (json.message) message = json.message;
    } catch {
      /* keep raw */
    }
    throw new Error(
      message || `LinkedIn posts create failed (HTTP ${res.status})`,
    );
  }

  return postId;
}

function postUrlFromId(postId: string) {
  // Feed permalink works for both share and ugcPost URNs.
  return `https://www.linkedin.com/feed/update/${encodeURIComponent(postId)}`;
}

/**
 * Upload today's campaign MP4 and publish it on the LinkedIn company page.
 * Falls back to a text post (with campaign URL in commentary) if video fails.
 */
export async function postVideoToLinkedInPage(opts: {
  commentary: string;
  title?: string;
  videoUrl: string;
  allowTextFallback?: boolean;
}): Promise<LinkedInPostResult> {
  if (!linkedInPageConfigured()) {
    return {
      configured: false,
      posted: false,
      skipped: true,
      error:
        "LINKEDIN_ORGANIZATION_ID and LINKEDIN_ACCESS_TOKEN (or refresh trio) not set",
    };
  }

  const ownerUrn = organizationUrn();
  const title = (opts.title || "SmartPatrol ANPR").slice(0, 200);

  try {
    const [accessToken, videoBytes] = await Promise.all([
      getAccessToken(),
      fetchVideoBytes(opts.videoUrl),
    ]);
    const videoUrn = await uploadVideoAsset(accessToken, ownerUrn, videoBytes);
    const postId = await createOrganizationPost(
      accessToken,
      ownerUrn,
      opts.commentary,
      { id: videoUrn, title },
    );
    return {
      configured: true,
      posted: true,
      postId,
      videoUrn,
      url: postUrlFromId(postId),
      kind: "video",
    };
  } catch (err) {
    const message = annotateLinkedInError(
      err instanceof Error ? err.message : "LinkedIn publish failed",
    );
    if (opts.allowTextFallback === false) {
      return { configured: true, posted: false, error: message, kind: "video" };
    }
    try {
      const accessToken = await getAccessToken();
      const postId = await createOrganizationPost(
        accessToken,
        ownerUrn,
        opts.commentary,
      );
      return {
        configured: true,
        posted: true,
        postId,
        url: postUrlFromId(postId),
        kind: "text",
        error: `Video failed (${message}); posted text fallback`,
      };
    } catch (fallbackErr) {
      return {
        configured: true,
        posted: false,
        kind: "video",
        error:
          fallbackErr instanceof Error
            ? `Video failed (${message}); text also failed (${annotateLinkedInError(fallbackErr.message)})`
            : message,
      };
    }
  }
}

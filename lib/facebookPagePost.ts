/**
 * Post to the CloudGen Facebook Page via Graph API.
 * Requires META_PAGE_ID + META_PAGE_ACCESS_TOKEN (Page token with pages_manage_posts).
 */

export type FacebookPostResult = {
  configured: boolean;
  posted: boolean;
  skipped?: boolean;
  postId?: string;
  error?: string;
  /** photo | video | link */
  kind?: "photo" | "video" | "link";
};

export function facebookPageConfigured() {
  return Boolean(
    process.env.META_PAGE_ID?.trim() &&
      process.env.META_PAGE_ACCESS_TOKEN?.trim(),
  );
}

function annotateFacebookError(message: string) {
  if (/session has expired|access token.*expired|OAuthException/i.test(message)) {
    return `${message} — remint a never-expiring Page token with scripts/mint-facebook-page-token.mjs and update META_PAGE_ACCESS_TOKEN in Vercel`;
  }
  return message;
}

async function graphFormPost(
  path: string,
  fields: Record<string, string>,
): Promise<{ id?: string; error?: { message?: string }; status: number }> {
  const token = process.env.META_PAGE_ACCESS_TOKEN!.trim();
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  body.set("access_token", token);

  const res = await fetch(
    `https://graph.facebook.com/v21.0/${path.replace(/^\//, "")}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(55_000),
    },
  );
  const json = (await res.json().catch(() => ({}))) as {
    id?: string;
    error?: { message?: string };
  };
  return { ...json, status: res.status };
}

/**
 * Create a feed post on the Page. Optionally attach a link (Open Graph preview).
 */
export async function postToFacebookPage(opts: {
  message: string;
  link?: string;
}): Promise<FacebookPostResult> {
  if (!facebookPageConfigured()) {
    return {
      configured: false,
      posted: false,
      skipped: true,
      kind: "link",
      error: "META_PAGE_ID / META_PAGE_ACCESS_TOKEN not set",
    };
  }

  const pageId = process.env.META_PAGE_ID!.trim();
  const fields: Record<string, string> = { message: opts.message };
  if (opts.link) fields.link = opts.link;

  try {
    const json = await graphFormPost(`/${pageId}/feed`, fields);
    if (!json.id) {
      return {
        configured: true,
        posted: false,
        kind: "link",
        error: annotateFacebookError(
          json.error?.message || `Facebook Graph API HTTP ${json.status}`,
        ),
      };
    }
    return { configured: true, posted: true, postId: json.id, kind: "link" };
  } catch (err) {
    return {
      configured: true,
      posted: false,
      kind: "link",
      error: annotateFacebookError(
        err instanceof Error ? err.message : "Facebook post failed",
      ),
    };
  }
}

/**
 * Publish a photo post. Meta fetches `url` from your public site.
 * Prefer this for daily rotating visuals (different image each day).
 */
export async function postPhotoToFacebookPage(opts: {
  caption: string;
  /** Absolute https URL to a public JPEG/PNG */
  imageUrl: string;
}): Promise<FacebookPostResult> {
  if (!facebookPageConfigured()) {
    return {
      configured: false,
      posted: false,
      skipped: true,
      kind: "photo",
      error: "META_PAGE_ID / META_PAGE_ACCESS_TOKEN not set",
    };
  }

  const pageId = process.env.META_PAGE_ID!.trim();

  try {
    const json = await graphFormPost(`/${pageId}/photos`, {
      url: opts.imageUrl,
      caption: opts.caption,
      published: "true",
    });
    if (!json.id) {
      return {
        configured: true,
        posted: false,
        kind: "photo",
        error: annotateFacebookError(
          json.error?.message || `Facebook Graph API HTTP ${json.status}`,
        ),
      };
    }
    return { configured: true, posted: true, postId: json.id, kind: "photo" };
  } catch (err) {
    return {
      configured: true,
      posted: false,
      kind: "photo",
      error: annotateFacebookError(
        err instanceof Error ? err.message : "Facebook photo post failed",
      ),
    };
  }
}

/**
 * Publish a Page video. Meta fetches `fileUrl` from your public site.
 */
export async function postVideoToFacebookPage(opts: {
  description: string;
  title?: string;
  /** Absolute https URL to a public MP4 */
  fileUrl: string;
}): Promise<FacebookPostResult> {
  if (!facebookPageConfigured()) {
    return {
      configured: false,
      posted: false,
      skipped: true,
      kind: "video",
      error: "META_PAGE_ID / META_PAGE_ACCESS_TOKEN not set",
    };
  }

  const pageId = process.env.META_PAGE_ID!.trim();
  const fields: Record<string, string> = {
    file_url: opts.fileUrl,
    description: opts.description,
    published: "true",
  };
  if (opts.title) fields.title = opts.title;

  try {
    const json = await graphFormPost(`/${pageId}/videos`, fields);
    if (!json.id) {
      return {
        configured: true,
        posted: false,
        kind: "video",
        error: annotateFacebookError(
          json.error?.message || `Facebook Graph API HTTP ${json.status}`,
        ),
      };
    }
    return { configured: true, posted: true, postId: json.id, kind: "video" };
  } catch (err) {
    return {
      configured: true,
      posted: false,
      kind: "video",
      error: annotateFacebookError(
        err instanceof Error ? err.message : "Facebook video post failed",
      ),
    };
  }
}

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
};

export function facebookPageConfigured() {
  return Boolean(
    process.env.META_PAGE_ID?.trim() &&
      process.env.META_PAGE_ACCESS_TOKEN?.trim(),
  );
}

/**
 * Create a feed post on the Page. Optionally attach a link (Open Graph preview).
 */
export async function postToFacebookPage(opts: {
  message: string;
  link?: string;
}): Promise<FacebookPostResult> {
  const pageId = process.env.META_PAGE_ID?.trim();
  const token = process.env.META_PAGE_ACCESS_TOKEN?.trim();

  if (!pageId || !token) {
    return {
      configured: false,
      posted: false,
      skipped: true,
      error: "META_PAGE_ID / META_PAGE_ACCESS_TOKEN not set",
    };
  }

  const body = new URLSearchParams();
  body.set("message", opts.message);
  if (opts.link) body.set("link", opts.link);
  body.set("access_token", token);

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/feed`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(25_000),
      },
    );
    const json = (await res.json().catch(() => ({}))) as {
      id?: string;
      error?: { message?: string };
    };

    if (!res.ok || !json.id) {
      return {
        configured: true,
        posted: false,
        error:
          json.error?.message || `Facebook Graph API HTTP ${res.status}`,
      };
    }

    return {
      configured: true,
      posted: true,
      postId: json.id,
    };
  } catch (err) {
    return {
      configured: true,
      posted: false,
      error: err instanceof Error ? err.message : "Facebook post failed",
    };
  }
}

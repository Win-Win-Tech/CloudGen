import { site } from "@/lib/site";

export function indexNowKey() {
  return process.env.INDEXNOW_KEY?.trim() || "";
}

export function indexNowConfigured() {
  return Boolean(indexNowKey());
}

export function indexNowKeyLocation() {
  return `${site.url.replace(/\/$/, "")}/api/seo/indexnow-key`;
}

export async function pingIndexNow(urls: string[]) {
  const key = indexNowKey();
  if (!key) {
    return { ok: false as const, skipped: true as const, submitted: 0 };
  }
  const host = new URL(site.url).hostname;
  const unique = [...new Set(urls.filter(Boolean))].slice(0, 100);
  if (!unique.length) {
    return { ok: true as const, skipped: false as const, submitted: 0 };
  }
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key,
      keyLocation: indexNowKeyLocation(),
      urlList: unique,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  return {
    ok: res.ok || res.status === 202,
    skipped: false as const,
    submitted: unique.length,
    status: res.status,
  };
}

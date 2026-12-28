import { createHmac } from "node:crypto";
import { site } from "@/lib/site";

const KEY_PATTERN = /^[A-Za-z0-9-]{8,128}$/;

export function indexNowKey() {
  const configured = process.env.INDEXNOW_KEY?.trim();
  if (configured) return KEY_PATTERN.test(configured) ? configured : "";
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || process.env.NODE_ENV !== "production") return "";
  return createHmac("sha256", secret).update("cloudgen-indexnow").digest("hex").slice(0, 32);
}

export function indexNowConfigured() {
  return Boolean(indexNowKey());
}

/** IndexNow only covers URLs below the key file's folder, so it lives at the root. */
export function indexNowKeyLocation() {
  return `${site.url.replace(/\/$/, "")}/indexnow-key.txt`;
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
  const keyLocation = indexNowKeyLocation();
  const hosted = await fetch(keyLocation, {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const hostedKey = hosted.ok ? (await hosted.text()).trim() : "";
  if (hostedKey !== key) {
    throw new Error(`IndexNow key file at ${keyLocation} is not serving the configured key (HTTP ${hosted.status}).`);
  }
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key,
      keyLocation,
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

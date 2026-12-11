import { createHmac, timingSafeEqual } from "node:crypto";
import { site } from "@/lib/site";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function unsubscribeSecret() {
  return (
    process.env.OUTREACH_UNSUBSCRIBE_SECRET?.trim() ||
    process.env.CRM_UNSUBSCRIBE_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    "cloudgen-outreach-dev-secret"
  );
}

export function outreachUnsubscribeToken(email: string) {
  return createHmac("sha256", unsubscribeSecret())
    .update(`outreach-unsub:${normalizeEmail(email)}`)
    .digest("hex")
    .slice(0, 32);
}

export function verifyOutreachUnsubscribeToken(email: string, token: string) {
  const expected = outreachUnsubscribeToken(email);
  try {
    return timingSafeEqual(
      Buffer.from(expected),
      Buffer.from(String(token || "")),
    );
  } catch {
    return false;
  }
}

export function outreachUnsubscribeUrl(email: string) {
  const u = new URL("/api/outreach/unsubscribe", site.url);
  u.searchParams.set("email", normalizeEmail(email));
  u.searchParams.set("token", outreachUnsubscribeToken(email));
  return u.toString();
}

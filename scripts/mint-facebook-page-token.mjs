#!/usr/bin/env node
/**
 * Mint a long-lived (often never-expiring) Facebook Page access token.
 *
 * Short-lived Graph Explorer tokens expire in hours/days and break the
 * daily ANPR Facebook auto-post. Use this once, then paste the result into
 * Vercel as META_PAGE_ACCESS_TOKEN.
 *
 * Prerequisites:
 * 1. Meta Developer App → App ID + App Secret
 * 2. Graph API Explorer: User token with pages_show_list, pages_manage_posts,
 *    pages_read_engagement (and business_management if needed)
 * 3. Know your Page ID (CloudGen Page Graph id)
 *
 * Usage:
 *   META_APP_ID=... META_APP_SECRET=... META_SHORT_USER_TOKEN=... \
 *     node scripts/mint-facebook-page-token.mjs
 *
 * Optional:
 *   META_PAGE_ID=482537171606958   (filters to that page; otherwise lists all)
 */

const appId = process.env.META_APP_ID?.trim();
const appSecret = process.env.META_APP_SECRET?.trim();
const shortUserToken = process.env.META_SHORT_USER_TOKEN?.trim();
const wantedPageId = process.env.META_PAGE_ID?.trim();

if (!appId || !appSecret || !shortUserToken) {
  console.error(
    "Set META_APP_ID, META_APP_SECRET, and META_SHORT_USER_TOKEN first.",
  );
  console.error(
    "META_SHORT_USER_TOKEN = short-lived User token from Graph API Explorer.",
  );
  process.exit(1);
}

async function getJson(url) {
  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok || json.error) {
    throw new Error(
      json.error?.message || `HTTP ${res.status}: ${JSON.stringify(json)}`,
    );
  }
  return json;
}

async function main() {
  console.log("Exchanging short-lived user token → long-lived user token...\n");

  const exchangeUrl = new URL("https://graph.facebook.com/v21.0/oauth/access_token");
  exchangeUrl.searchParams.set("grant_type", "fb_exchange_token");
  exchangeUrl.searchParams.set("client_id", appId);
  exchangeUrl.searchParams.set("client_secret", appSecret);
  exchangeUrl.searchParams.set("fb_exchange_token", shortUserToken);

  const exchanged = await getJson(exchangeUrl);
  const longUserToken = exchanged.access_token;
  if (!longUserToken) {
    throw new Error("No long-lived user token returned");
  }
  const expiresIn = exchanged.expires_in
    ? `${Math.round(Number(exchanged.expires_in) / 86400)} days`
    : "unknown";
  console.log(`Long-lived user token OK (expires_in ≈ ${expiresIn})\n`);

  console.log("Fetching Page tokens via /me/accounts...\n");
  const accountsUrl = new URL("https://graph.facebook.com/v21.0/me/accounts");
  accountsUrl.searchParams.set("fields", "id,name,access_token");
  accountsUrl.searchParams.set("access_token", longUserToken);
  const accounts = await getJson(accountsUrl);
  const pages = accounts.data || [];
  if (!pages.length) {
    throw new Error(
      "No Pages returned. Use a User token (not Page token) with pages_show_list.",
    );
  }

  const match = wantedPageId
    ? pages.find((p) => String(p.id) === wantedPageId)
    : pages[0];

  if (wantedPageId && !match) {
    console.error("Pages available:");
    for (const p of pages) console.error(`  ${p.id}  ${p.name}`);
    throw new Error(`META_PAGE_ID=${wantedPageId} not found in /me/accounts`);
  }

  console.log("Add these to Vercel Production env:\n");
  console.log(`META_PAGE_ID=${match.id}`);
  console.log(`META_PAGE_ACCESS_TOKEN=${match.access_token}`);
  console.log("\nPage name:", match.name);
  console.log(
    "\nA Page token obtained from a long-lived user token usually does not expire.",
  );
  console.log("Redeploy Production after saving the env vars.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

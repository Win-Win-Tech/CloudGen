#!/usr/bin/env node
/**
 * One-time helper to mint a LinkedIn OAuth access (+ refresh) token for
 * posting to the company page via Community Management API.
 *
 * Prerequisites:
 * 1. Create an app at https://www.linkedin.com/developers/apps/
 * 2. Associate + verify the CloudGen LinkedIn Page (org 99160431)
 * 3. Products → request Community Management API access
 * 4. Auth → add redirect URL: http://127.0.0.1:53683/oauth2callback
 * 5. Scopes must include w_organization_social (appears after product approval)
 *
 * Usage:
 *   LINKEDIN_CLIENT_ID=... LINKEDIN_CLIENT_SECRET=... \
 *     node scripts/mint-linkedin-token.mjs
 *
 * Optional:
 *   LINKEDIN_ORGANIZATION_ID=99160431
 *   LINKEDIN_SCOPES="w_organization_social r_organization_social"
 *
 * Then paste the printed values into Vercel Production env and Redeploy.
 *
 * Access tokens last ~60 days. Refresh tokens (~1 year) are issued when the
 * app is approved for programmatic refresh (Marketing / Community Management).
 * Re-run this script when either expires.
 */

import http from "node:http";
import { URL } from "node:url";

const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
const orgId = (process.env.LINKEDIN_ORGANIZATION_ID || "99160431").trim();
const redirectUri = "http://127.0.0.1:53683/oauth2callback";
const scopes = (
  process.env.LINKEDIN_SCOPES ||
  "w_organization_social r_organization_social"
).trim();

if (!clientId || !clientSecret) {
  console.error("Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET first.");
  process.exit(1);
}

const authUrl = new URL("https://www.linkedin.com/oauth/v2/authorization");
authUrl.searchParams.set("response_type", "code");
authUrl.searchParams.set("client_id", clientId);
authUrl.searchParams.set("redirect_uri", redirectUri);
authUrl.searchParams.set("scope", scopes);
authUrl.searchParams.set("state", "cloudgen-linkedin");

console.log(
  "Open this URL in your browser and approve as a LinkedIn Page admin:\n",
);
console.log(authUrl.toString());
console.log("\nWaiting for OAuth callback on", redirectUri, "...\n");

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1:53683");
    if (url.pathname !== "/oauth2callback") {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const err = url.searchParams.get("error");
    if (err) {
      const desc = url.searchParams.get("error_description") || err;
      res.writeHead(400, { "Content-Type": "text/plain" });
      res.end(`OAuth error: ${desc}`);
      console.error("OAuth error:", desc);
      server.close();
      process.exit(1);
    }
    const code = url.searchParams.get("code");
    if (!code) {
      res.writeHead(400);
      res.end("Missing code");
      return;
    }

    const tokenRes = await fetch(
      "https://www.linkedin.com/oauth/v2/accessToken",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          client_secret: clientSecret,
        }),
      },
    );
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.access_token) {
      throw new Error(
        tokens.error_description ||
          tokens.error ||
          `Token exchange failed (HTTP ${tokenRes.status})`,
      );
    }

    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("OK — you can close this tab and return to the terminal.");

    console.log("\nAdd these to Vercel Production env:\n");
    console.log(`LINKEDIN_ORGANIZATION_ID=${orgId}`);
    console.log(`LINKEDIN_CLIENT_ID=${clientId}`);
    console.log(`LINKEDIN_CLIENT_SECRET=${clientSecret}`);
    console.log(`LINKEDIN_ACCESS_TOKEN=${tokens.access_token}`);
    if (tokens.refresh_token) {
      console.log(`LINKEDIN_REFRESH_TOKEN=${tokens.refresh_token}`);
    } else {
      console.log(
        "# No refresh_token returned — LinkedIn only issues these to approved MDP / Community Management partners. Re-mint before access_token expires (~60 days).",
      );
    }
    if (tokens.expires_in) {
      console.log(`# access_token expires_in=${tokens.expires_in}s`);
    }
    if (tokens.refresh_token_expires_in) {
      console.log(
        `# refresh_token expires_in=${tokens.refresh_token_expires_in}s`,
      );
    }
    console.log(`# scopes=${tokens.scope || scopes}`);
    console.log(
      `# Company admin: https://www.linkedin.com/company/${orgId}/admin/dashboard/`,
    );

    server.close();
    process.exit(0);
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end("OAuth failed — see terminal");
    server.close();
    process.exit(1);
  }
});

server.listen(53683, "127.0.0.1");

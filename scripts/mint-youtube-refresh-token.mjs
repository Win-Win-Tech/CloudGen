#!/usr/bin/env node
/**
 * One-time helper to mint a YouTube OAuth refresh token.
 *
 * Prerequisites:
 * 1. Google Cloud project with YouTube Data API v3 enabled
 * 2. OAuth client (Desktop or Web) → copy client id + secret
 * 3. OAuth consent screen includes yourself as a test user (while in Testing)
 *
 * IMPORTANT (Testing apps):
 * Google OAuth apps in "Testing" publish status expire refresh tokens after
 * ~7 days. If daily uploads start failing with invalid_grant, re-run this
 * script, or publish the consent screen / keep re-minting.
 *
 * If invalid_grant appears sooner, revoke app access at
 * https://myaccount.google.com/permissions then re-run with prompt=consent.
 *
 * Usage:
 *   YOUTUBE_CLIENT_ID=... YOUTUBE_CLIENT_SECRET=... node scripts/mint-youtube-refresh-token.mjs
 *
 * Then paste the printed refresh token into Vercel as YOUTUBE_REFRESH_TOKEN
 * (full value, no spaces/quotes) and Redeploy Production.
 */

import http from "node:http";
import { URL } from "node:url";
import { OAuth2Client } from "google-auth-library";

const clientId = process.env.YOUTUBE_CLIENT_ID?.trim();
const clientSecret = process.env.YOUTUBE_CLIENT_SECRET?.trim();
const redirectUri = "http://127.0.0.1:53682/oauth2callback";
const scope = "https://www.googleapis.com/auth/youtube.upload";

if (!clientId || !clientSecret) {
  console.error("Set YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET first.");
  process.exit(1);
}

const oauth2 = new OAuth2Client(clientId, clientSecret, redirectUri);
const authUrl = oauth2.generateAuthUrl({
  access_type: "offline",
  prompt: "consent",
  scope: [scope],
});

console.log("Open this URL in your browser and approve YouTube upload access:\n");
console.log(authUrl);
console.log("\nWaiting for OAuth callback on", redirectUri, "...\n");

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1:53682");
    if (url.pathname !== "/oauth2callback") {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const code = url.searchParams.get("code");
    if (!code) {
      res.writeHead(400);
      res.end("Missing code");
      return;
    }
    const { tokens } = await oauth2.getToken(code);
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("OK — you can close this tab and return to the terminal.");
    console.log("\nAdd these to Vercel Production env:\n");
    console.log(`YOUTUBE_CLIENT_ID=${clientId}`);
    console.log(`YOUTUBE_CLIENT_SECRET=${clientSecret}`);
    console.log(`YOUTUBE_REFRESH_TOKEN=${tokens.refresh_token || "(missing — revoke app access and retry with prompt=consent)"}`);
    console.log("YOUTUBE_PRIVACY_STATUS=public");
    server.close();
    process.exit(tokens.refresh_token ? 0 : 2);
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end("OAuth failed — see terminal");
    server.close();
    process.exit(1);
  }
});

server.listen(53682, "127.0.0.1");

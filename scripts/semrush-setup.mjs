#!/usr/bin/env node
/**
 * Create or reuse the Semrush project for cloudgentechnologies.com,
 * configure Site Audit, and start a weekly crawl.
 *
 * Requires SEMRUSH_API_KEY with read-and-write permission.
 * Optional: SEMRUSH_PROJECT_ID, SEMRUSH_TRACK_KEYWORDS=true
 *
 * Position Tracking costs 100 API units per keyword, so keyword tracking
 * stays off unless SEMRUSH_TRACK_KEYWORDS=true.
 */

import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const DOMAIN = "cloudgentechnologies.com";
const WWW = "www.cloudgentechnologies.com";
const API = "https://api.semrush.com";

const TRACK_KEYWORDS = [
  "guard tour system India",
  "QR checkpoint patrol software",
  "face biometric attendance software India",
  "visitor management system India",
  "vehicle entry exit software",
  "ANPR boom barrier India",
  "CCTV AI surveillance",
  "security guard management software India",
  "SmartPatrol",
  "CloudGen Technologies",
  "guard tour system Madurai",
  "visitor management Madurai",
];

function loadEnvFile(name) {
  const path = resolve(process.cwd(), name);
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const apiKey = process.env.SEMRUSH_API_KEY?.trim();
if (!apiKey) {
  console.error("Set SEMRUSH_API_KEY to a Semrush v4 API key, then rerun npm run semrush:setup.");
  process.exit(1);
}

async function semrush(path, { method = "GET", query, body } = {}) {
  const url = new URL(`${API}${path}`);
  for (const [key, value] of Object.entries(query || {})) {
    if (value === undefined || value === "") continue;
    url.searchParams.set(key, String(value));
  }
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Apikey ${apiKey}`,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { message: text.slice(0, 300) };
  }
  if (!res.ok) {
    const message =
      json?.error?.message || json?.message || json?.error || `HTTP ${res.status}`;
    const err = new Error(String(message));
    err.status = res.status;
    err.body = json;
    throw err;
  }
  return json;
}

function projectsFrom(payload) {
  return payload?.data || [];
}

async function findOrCreateProject() {
  const listed = await semrush("/apis/v4/projects/v1/projects", {
    query: { scope: "ALL", limit: 100 },
  });
  const existing = projectsFrom(listed).find((project) => {
    const domain = String(project.domain || "")
      .replace(/^www\./, "")
      .toLowerCase();
    return domain === DOMAIN;
  });
  if (existing) {
    console.log(`Reusing Semrush project ${existing.project_id} (${existing.project_name}).`);
    return existing.project_id;
  }

  const created = await semrush("/apis/v4/projects/v1/projects", {
    method: "POST",
    body: {
      domain: DOMAIN,
      project_name: "CloudGen Technologies",
    },
  });
  const id = created?.data?.project_id;
  if (!id) throw new Error("Semrush created a project without an id.");
  console.log(`Created Semrush project ${id}.`);
  return id;
}

async function ensureSiteAudit(projectId) {
  try {
    await semrush(`/apis/v4/site-audit/v1/campaigns/${projectId}/progress`);
    console.log("Site Audit campaign already exists.");
  } catch (err) {
    if (err.status && err.status !== 404) {
      console.log(`Site Audit lookup: ${err.message}. Trying to create the campaign.`);
    }
    await semrush("/apis/v4/site-audit/v1/campaigns", {
      method: "POST",
      query: { project_id: projectId },
      body: {
        settings: {
          domain: WWW,
          page_limit: 1500,
          scheme: "HTTPS",
          crawl_source: { website: {} },
          schedule: "WEEKLY_MONDAY",
          user_agent_type: "SITE_AUDIT_DESKTOP",
          js_rendering: "DISABLED",
          crawl_subdomains: false,
          email_notification_enabled: true,
          removed_parameters: ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"],
        },
      },
    });
    console.log("Created Site Audit campaign for https://www.cloudgentechnologies.com.");
  }

  const started = await semrush(`/apis/v4/site-audit/v1/campaigns/${projectId}/start`, {
    method: "POST",
  });
  console.log(
    `Started Site Audit. Report id: ${started?.data?.audit_report_id || "pending"}.`,
  );
}

async function ensurePositionTracking(projectId) {
  if (String(process.env.SEMRUSH_TRACK_KEYWORDS || "").toLowerCase() !== "true") {
    console.log(
      "Skipped Position Tracking. Set SEMRUSH_TRACK_KEYWORDS=true to add the India keyword set (100 API units per keyword).",
    );
    return;
  }

  const listed = await semrush("/apis/v4/position-tracking/v1/seo/campaigns", {
    query: { project_id: projectId },
  }).catch(() => null);

  const campaigns = listed?.data || [];
  if (campaigns.length) {
    console.log(`Position Tracking already has ${campaigns.length} campaign(s).`);
    return;
  }

  const created = await semrush("/apis/v4/position-tracking/v1/seo/campaigns", {
    method: "POST",
    body: {
      project_id: projectId,
      title: "CloudGen India desktop",
      engine: "GOOGLE",
      device: "DESKTOP",
      location_id: 2356,
      language_code: "en",
      tracking_url: DOMAIN,
      volume_type: "NATIONAL",
      weekly_notification: true,
      keywords: TRACK_KEYWORDS.map((keyword) => ({
        keyword,
        tags: ["smartpatrol", "india"],
      })),
    },
  });
  console.log(
    `Created Position Tracking campaign ${created?.data?.campaign_id || ""} with ${TRACK_KEYWORDS.length} keywords.`,
  );
}

const projectId = await findOrCreateProject();
await ensureSiteAudit(projectId);
await ensurePositionTracking(projectId);

console.log("");
console.log("Next in the Semrush UI:");
console.log("1. Open the CloudGen Technologies project.");
console.log("2. Connect Google Analytics 4 property G-XKMY6JJQ1T and Search Console sc-domain:cloudgentechnologies.com.");
console.log(`3. Save SEMRUSH_PROJECT_ID=${projectId} in the website environment.`);
console.log("4. Keep SEMRUSH_API_KEY on the server only.");

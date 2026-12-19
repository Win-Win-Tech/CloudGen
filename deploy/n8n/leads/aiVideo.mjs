/**
 * AI video marketing pipeline for n8n.
 * Writes a grounded SmartPatrol script, submits it to Runway or Luma when a key
 * is set, stores the MP4 on the VPS, and emails sales a review pack.
 * Existing campaign videos stay available as the fallback cut.
 */

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { istDateKey } from "./logic.mjs";

const SITE = (process.env.CLOUDGEN_SITE_URL || "https://www.cloudgentechnologies.com").replace(/\/$/, "");
const PUBLIC_BASE = (process.env.N8N_PUBLIC_URL || "http://127.0.0.1:5678").replace(/\/$/, "");
const VIDEO_DIR = process.env.AI_VIDEO_DIR || "/data/ai-videos";
const FILE_SECRET =
  process.env.AI_VIDEO_FILE_SECRET ||
  process.env.UNSUBSCRIBE_SECRET ||
  process.env.LEADS_INTERNAL_TOKEN ||
  "cloudgen-ai-video";

const REGIONS = [
  { id: "india", label: "India", markets: "Madurai, Chennai, Bengaluru, Hyderabad and Mumbai" },
  { id: "apac", label: "APAC", markets: "Australia, Singapore, Malaysia and the wider Asia-Pacific" },
  { id: "emea", label: "EMEA", markets: "UAE, Saudi Arabia, UK and wider Europe, Middle East and Africa" },
  { id: "us", label: "US", markets: "United States and Canada" },
];

const PRODUCTS = [
  {
    id: "face-attendance",
    name: "Face Biometric Attendance System",
    flow: "Guard face punch → liveness check → geofence check → supervisor attendance trail",
    summary: "Guards punch on the Android app with a live face capture. Geofence checks prove the punch happened on site.",
    pagePath: "/campaigns/face-biometric-attendance",
    videoPath: "/campaigns/face-biometric-attendance-campaign.mp4",
    scene: "A security guard at a factory gate uses an Android phone for a live face punch, then a supervisor reviews the attendance trail.",
  },
  {
    id: "qr-patrolling",
    name: "QR Code Checkpoint Scan Patrolling System",
    flow: "Place QR codes → guard walks the route → scan checkpoint → time and location proof",
    summary: "Guards walk the assigned route and scan wall or post QR codes. Each scan stores time and location proof.",
    pagePath: "/campaigns/qr-checkpoint-patrol",
    videoPath: "/campaigns/qr-checkpoint-patrol-campaign.mp4",
    scene: "A night-shift guard walks a warehouse corridor and scans a wall QR checkpoint with a smartphone.",
  },
  {
    id: "visitor-management",
    name: "Visitor Management System",
    flow: "Register visitor → QR pass → gate scan → host approval → checkout",
    summary: "Staff-led gate check-in with a digital QR pass, host approval, restricted-zone and long-stay SOS, then QR checkout.",
    pagePath: "/campaigns/visitor-management",
    videoPath: "/campaigns/visitor-management-animated-vo.mp4",
    scene: "A society gate desk issues a QR visitor pass, security scans it, and the host is notified on a phone.",
  },
  {
    id: "vehicle-management",
    name: "Vehicle Management System (ANPR + Boom Barrier)",
    flow: "Plate read → rule match → boom open or blacklist SOS → check-in, check-out and overstay",
    summary: "Read the plate by CCTV or the Guards app, match site rules, then open or hold the boom and raise blacklist or whitelist SOS.",
    pagePath: "/campaigns/anpr-boom-barrier",
    videoPath: "/campaigns/anpr-boom-barrier-campaign.mp4",
    scene: "A car approaches a campus gate, a camera reads the plate, and the boom barrier opens for an allowed vehicle.",
  },
  {
    id: "cctv-attendance",
    name: "CCTV Attendance System",
    flow: "Person passes a choke-point camera → presence marked from video → supervisor log",
    summary: "Existing cameras at a choke point mark presence from video, so that lane does not need a phone punch.",
    pagePath: "/solutions/vision-ai-cctv",
    videoPath: "/campaigns/face-biometric-attendance-campaign.mp4",
    scene: "Workers pass a fixed camera at a well-lit factory turnstile while a supervisor watches the presence log.",
  },
  {
    id: "people-counting",
    name: "CCTV People Counting",
    flow: "Camera covers the zone → people counted → peak load used for staffing",
    summary: "Cameras count people at lobbies, canteens and event zones so operations can see peak load.",
    pagePath: "/solutions/vision-ai-cctv",
    videoPath: "/campaigns/people-demographics-sos-campaign.mp4",
    scene: "A mall lobby camera view shows people entering, with a simple occupancy count on a control-room screen.",
  },
  {
    id: "anpr",
    name: "CCTV ANPR → Plate Match → Barrier Open",
    flow: "Lane camera reads plate → registered list match → boom opens or exception SOS",
    summary: "Lane cameras read plates, match registered vehicles, drive the boom relay, and raise list SOS.",
    pagePath: "/campaigns/anpr-boom-barrier",
    videoPath: "/campaigns/anpr-boom-barrier-campaign.mp4",
    scene: "Close shot of a number plate at a gate camera, then the boom barrier lifting after a successful match.",
  },
  {
    id: "ocr",
    name: "CCTV / Mobile OCR for ID Cards",
    flow: "Capture ID card → extract ID number, name, phone and address → desk onboarding",
    summary: "Capture an ID card and extract ID number, name, phone and address instead of retyping at the desk.",
    pagePath: "/solutions/vision-ai-cctv",
    videoPath: "/campaigns/visitor-management-campaign.mp4",
    scene: "A gate officer photographs an ID card on a phone and the desk screen fills name and ID fields.",
  },
  {
    id: "people-incident-sos",
    name: "CCTV AI: People Shouting, Fighting or Falling — SOS Alerts",
    flow: "CCTV → People Shouting / Fighting / Falling down → Trigger SOS Alerts",
    summary: "Fixed cameras watch public and workplace zones for shouting, fighting or a person falling, then raise an SOS alert.",
    pagePath: "/campaigns/cctv-ai/people-incident-sos",
    videoPath: "/campaigns/people-incident-sos-campaign.mp4",
    scene: "A control-room operator receives an SOS alert from a corridor camera after a person falls.",
  },
  {
    id: "people-demographics-sos",
    name: "CCTV AI: People Count, Gender Count and Age Segregation — SOS Alerts",
    flow: "CCTV → People Count / Gender Count / Age Segregation → Trigger SOS Alerts",
    summary: "Count people by zone, gender and age band, then raise an SOS when a site rule is crossed.",
    pagePath: "/campaigns/cctv-ai/people-demographics-sos",
    videoPath: "/campaigns/people-demographics-sos-campaign.mp4",
    scene: "A campus entrance camera counts people, and an SOS appears when the lobby crosses its occupancy rule.",
  },
  {
    id: "vehicle-overspeed-sos",
    name: "CCTV AI: Vehicle Count and Overspeed — SOS Alerts",
    flow: "CCTV → Vehicle Count → Vehicle Overspeed → Trigger SOS Alerts",
    summary: "Count vehicles, detect overspeed, and trigger SOS alerts when a vehicle exceeds the site limit.",
    pagePath: "/campaigns/cctv-ai/vehicle-overspeed-sos",
    videoPath: "/campaigns/vehicle-overspeed-sos-campaign.mp4",
    scene: "An internal factory road camera flags a speeding vehicle and sends an SOS to security.",
  },
  {
    id: "anpr-extract-sos",
    name: "CCTV AI: Vehicle Number Plate Extract (ANPR) — SOS Alerts",
    flow: "CCTV → Vehicle Number Plate extract (ANPR) → Trigger SOS Alerts",
    summary: "Extract vehicle number plates and trigger SOS alerts for blacklist, unknown or exception plates.",
    pagePath: "/campaigns/cctv-ai/anpr-extract-sos",
    videoPath: "/campaigns/anpr-extract-sos-campaign.mp4",
    scene: "A gate camera extracts a plate, the desk sees an unknown-plate SOS, and the boom stays closed.",
  },
  {
    id: "vehicle-count-sos",
    name: "CCTV AI: Vehicle Count — SOS Alerts",
    flow: "CCTV → Vehicle Count → Trigger SOS Alerts",
    summary: "Count vehicles at gates, yards and parking, then trigger SOS alerts when volume or timing crosses the site rule.",
    pagePath: "/campaigns/cctv-ai/vehicle-count-sos",
    videoPath: "/campaigns/vehicle-count-sos-campaign.mp4",
    scene: "A parking ramp camera counts vehicles and raises an SOS when the lot reaches capacity.",
  },
  {
    id: "table-cleanliness-sos",
    name: "CCTV AI: Restaurant Table Not Clean — SOS Alerts",
    flow: "CCTV → Restaurant Table not Clean → Trigger SOS Alerts",
    summary: "Detect a restaurant table that is not clean and trigger SOS alerts so service can recover.",
    pagePath: "/campaigns/cctv-ai/table-cleanliness-sos",
    videoPath: "/campaigns/table-cleanliness-sos-campaign.mp4",
    scene: "A restaurant floor camera spots an uncleared table after guests leave and alerts the floor supervisor.",
  },
  {
    id: "waiter-response-sos",
    name: "CCTV AI: Guest Waiting and Waiter Not Arrived — SOS Alerts",
    flow: "CCTV → Customer sitting for a long time at a table, waiter not arrived → Trigger SOS Alerts",
    summary: "Detect a guest waiting a long time without a waiter, then trigger SOS alerts for the floor team.",
    pagePath: "/campaigns/cctv-ai/waiter-response-sos",
    videoPath: "/campaigns/waiter-response-sos-campaign.mp4",
    scene: "Guests wait at a restaurant table, no waiter arrives, and the floor lead receives an SOS.",
  },
];

const memoryJobs = [];

function dayIndex(dateKey) {
  return Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000);
}

export function packForDay(date = new Date()) {
  const dateKey = istDateKey(date);
  const index = dayIndex(dateKey);
  const product = PRODUCTS[index % PRODUCTS.length];
  const region = REGIONS[index % REGIONS.length];
  return {
    dateKey,
    product,
    region,
    pageUrl: `${SITE}${product.pagePath}`,
    fallbackVideoUrl: `${SITE}${product.videoPath}`,
    demoUrl: `${SITE}/demo`,
  };
}

function runwayKey() {
  return (process.env.RUNWAY_API_KEY || process.env.RUNWAYML_API_SECRET || "").trim();
}

function lumaKey() {
  return (process.env.LUMA_API_KEY || process.env.LUMAAI_API_KEY || "").trim();
}

export function selectedProvider() {
  const requested = (process.env.VIDEO_AI_PROVIDER || "auto").trim().toLowerCase();
  if (requested === "runway" && runwayKey()) return "runway";
  if (requested === "luma" && lumaKey()) return "luma";
  if (requested === "auto" || requested === "") {
    if (runwayKey()) return "runway";
    if (lumaKey()) return "luma";
  }
  return "";
}

function clip(text, max) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  return value.length <= max ? value : `${value.slice(0, max - 1).trim()}…`;
}

function fallbackScript(pack) {
  const { product, region } = pack;
  return {
    headline: `${product.name} for ${region.label} sites`,
    voiceover: `${product.summary} SmartPatrol by CloudGen Technologies. Book a demo at cloudgentechnologies.com.`,
    caption: `${product.name}. ${product.flow}. Serving ${region.markets}. Demo: ${pack.demoUrl}`,
    prompt: clip(
      `Cinematic 16:9 marketing shot, natural light, no celebrity faces, no competitor logos, no readable fake UI text. ${product.scene} Setting suited to ${region.markets}. End on a calm security desk. Product: ${product.name}.`,
      900,
    ),
    source: "catalog",
  };
}

async function writeScript(pack) {
  const fallback = fallbackScript(pack);
  const key = (process.env.OPENAI_API_KEY || "").trim();
  if (!key) return fallback;
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content:
              "Write short B2B security marketing copy. Use only the facts given. Do not invent accuracy percentages, prices, customer names, or features.",
          },
          {
            role: "user",
            content: JSON.stringify({
              product: pack.product.name,
              flow: pack.product.flow,
              summary: pack.product.summary,
              region: pack.region.label,
              markets: pack.region.markets,
              scene: pack.product.scene,
              demoUrl: pack.demoUrl,
              ask: "Return JSON with headline, voiceover under 40 words, caption under 220 characters, and a visual prompt under 700 characters for an 8-second 16:9 video.",
            }),
          },
        ],
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) return fallback;
    const body = await response.json();
    const parsed = JSON.parse(body.choices?.[0]?.message?.content || "{}");
    return {
      headline: clip(parsed.headline || fallback.headline, 120),
      voiceover: clip(parsed.voiceover || fallback.voiceover, 320),
      caption: clip(parsed.caption || fallback.caption, 280),
      prompt: clip(parsed.prompt || fallback.prompt, 900),
      source: "openai",
    };
  } catch {
    return fallback;
  }
}

async function runwayStart(prompt) {
  const response = await fetch("https://api.dev.runwayml.com/v1/text_to_video", {
    method: "POST",
    headers: {
      authorization: `Bearer ${runwayKey()}`,
      "content-type": "application/json",
      "X-Runway-Version": "2024-11-06",
    },
    body: JSON.stringify({
      model: process.env.RUNWAY_MODEL || "gen4.5",
      promptText: prompt,
      ratio: "1280:720",
      duration: 8,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.id) {
    throw new Error(body.error || body.failure || `Runway start failed (${response.status})`);
  }
  return body.id;
}

async function runwayPoll(taskId) {
  const response = await fetch(`https://api.dev.runwayml.com/v1/tasks/${taskId}`, {
    headers: {
      authorization: `Bearer ${runwayKey()}`,
      "X-Runway-Version": "2024-11-06",
    },
    signal: AbortSignal.timeout(30_000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Runway poll failed (${response.status})`);
  if (body.status === "SUCCEEDED") return { state: "ready", url: body.output?.[0] || "" };
  if (body.status === "FAILED" || body.status === "CANCELLED") {
    return { state: "failed", error: body.failure || body.status };
  }
  return { state: "running" };
}

async function lumaStart(prompt) {
  const response = await fetch("https://api.lumalabs.ai/dream-machine/v1/generations", {
    method: "POST",
    headers: {
      authorization: `Bearer ${lumaKey()}`,
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      model: process.env.LUMA_MODEL || "ray-flash-2",
      aspect_ratio: "16:9",
      resolution: "720p",
      duration: "5s",
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.id) {
    throw new Error(body.detail || `Luma start failed (${response.status})`);
  }
  return body.id;
}

async function lumaPoll(taskId) {
  const response = await fetch(`https://api.lumalabs.ai/dream-machine/v1/generations/${taskId}`, {
    headers: {
      authorization: `Bearer ${lumaKey()}`,
      accept: "application/json",
    },
    signal: AbortSignal.timeout(30_000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || `Luma poll failed (${response.status})`);
  if (body.state === "completed") return { state: "ready", url: body.assets?.video || "" };
  if (body.state === "failed") return { state: "failed", error: body.failure_reason || "Luma generation failed" };
  return { state: "running" };
}

function fileSignature(id, exp) {
  return createHmac("sha256", FILE_SECRET).update(`${id}:${exp}`).digest("hex");
}

function signedFileUrl(id) {
  const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
  const sig = fileSignature(id, exp);
  return `${PUBLIC_BASE}/ai-video-files/${id}.mp4?exp=${exp}&sig=${sig}`;
}

function validFileSignature(id, exp, sig) {
  const expiry = Number(exp);
  if (!Number.isFinite(expiry) || expiry < Math.floor(Date.now() / 1000)) return false;
  const expected = fileSignature(id, expiry);
  const left = Buffer.from(String(sig || ""));
  const right = Buffer.from(expected);
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
}

async function downloadVideo(url, id) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`Could not download generated video (${response.status})`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 1000) throw new Error("Generated video looks empty");
  if (bytes.length > 80_000_000) throw new Error("Generated video is larger than 80 MB");
  await mkdir(VIDEO_DIR, { recursive: true });
  const path = join(VIDEO_DIR, `${id}.mp4`);
  await writeFile(path, bytes);
  return path;
}

function rowToJob(row) {
  if (!row) return null;
  return {
    id: row.id,
    dateKey: row.date_key,
    productId: row.product_id,
    region: row.region,
    status: row.status,
    provider: row.provider,
    providerJobId: row.provider_job_id,
    headline: row.headline,
    voiceover: row.voiceover,
    caption: row.caption,
    prompt: row.prompt,
    scriptSource: row.script_source,
    pageUrl: row.page_url,
    fallbackVideoUrl: row.fallback_video_url,
    filePath: row.file_path,
    error: row.error,
    digestSent: row.digest_sent,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function saveJob(client, job) {
  if (!client) {
    const index = memoryJobs.findIndex((item) => item.id === job.id);
    if (index >= 0) memoryJobs[index] = job;
    else memoryJobs.unshift(job);
    return job;
  }
  await client.query(
    `INSERT INTO cg_ai_video_jobs (
      id, date_key, product_id, region, status, provider, provider_job_id,
      headline, voiceover, caption, prompt, script_source, page_url, fallback_video_url,
      file_path, error, digest_sent, created_at, updated_at
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,NOW(),NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      status = EXCLUDED.status,
      provider = EXCLUDED.provider,
      provider_job_id = EXCLUDED.provider_job_id,
      headline = EXCLUDED.headline,
      voiceover = EXCLUDED.voiceover,
      caption = EXCLUDED.caption,
      prompt = EXCLUDED.prompt,
      script_source = EXCLUDED.script_source,
      file_path = EXCLUDED.file_path,
      error = EXCLUDED.error,
      digest_sent = EXCLUDED.digest_sent,
      updated_at = NOW()`,
    [
      job.id,
      job.dateKey,
      job.productId,
      job.region,
      job.status,
      job.provider,
      job.providerJobId,
      job.headline,
      job.voiceover,
      job.caption,
      job.prompt,
      job.scriptSource,
      job.pageUrl,
      job.fallbackVideoUrl,
      job.filePath,
      job.error,
      job.digestSent,
    ],
  );
  return job;
}

async function jobForDate(client, dateKey) {
  if (!client) return memoryJobs.find((job) => job.dateKey === dateKey) || null;
  const result = await client.query(
    `SELECT * FROM cg_ai_video_jobs WHERE date_key = $1 ORDER BY created_at DESC LIMIT 1`,
    [dateKey],
  );
  return rowToJob(result.rows[0]);
}

async function jobsByStatus(client, statuses) {
  if (!client) return memoryJobs.filter((job) => statuses.includes(job.status));
  const result = await client.query(
    `SELECT * FROM cg_ai_video_jobs WHERE status = ANY($1::text[]) ORDER BY created_at ASC`,
    [statuses],
  );
  return result.rows.map(rowToJob);
}

async function jobById(client, id) {
  if (!client) return memoryJobs.find((job) => job.id === id) || null;
  const result = await client.query(`SELECT * FROM cg_ai_video_jobs WHERE id = $1`, [id]);
  return rowToJob(result.rows[0]);
}

export async function migrateAiVideo(client) {
  if (!client) return;
  await client.query(`
    CREATE TABLE IF NOT EXISTS cg_ai_video_jobs (
      id TEXT PRIMARY KEY,
      date_key TEXT NOT NULL,
      product_id TEXT NOT NULL,
      region TEXT NOT NULL,
      status TEXT NOT NULL,
      provider TEXT,
      provider_job_id TEXT,
      headline TEXT,
      voiceover TEXT,
      caption TEXT,
      prompt TEXT,
      script_source TEXT,
      page_url TEXT,
      fallback_video_url TEXT,
      file_path TEXT,
      error TEXT,
      digest_sent BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS cg_ai_video_jobs_date_idx ON cg_ai_video_jobs (date_key);
  `);
}

export async function startAiVideoJob(client) {
  const pack = packForDay();
  const existing = await jobForDate(client, pack.dateKey);
  if (existing && existing.status !== "failed") {
    return { ok: true, reused: true, job: publicJob(existing) };
  }

  const script = await writeScript(pack);
  const provider = selectedProvider();
  const job = {
    id: randomUUID(),
    dateKey: pack.dateKey,
    productId: pack.product.id,
    region: pack.region.id,
    status: provider ? "submitted" : "fallback",
    provider: provider || "fallback",
    providerJobId: "",
    headline: script.headline,
    voiceover: script.voiceover,
    caption: script.caption,
    prompt: script.prompt,
    scriptSource: script.source,
    pageUrl: pack.pageUrl,
    fallbackVideoUrl: pack.fallbackVideoUrl,
    filePath: "",
    error: "",
    digestSent: false,
  };

  if (provider) {
    try {
      job.providerJobId = provider === "runway" ? await runwayStart(script.prompt) : await lumaStart(script.prompt);
      job.status = "running";
    } catch (error) {
      job.status = "fallback";
      job.provider = "fallback";
      job.error = error instanceof Error ? error.message : "Video generation could not start";
    }
  }

  await saveJob(client, job);
  return { ok: true, reused: false, job: publicJob(job) };
}

async function refreshJob(client, job) {
  if (job.status !== "running" && job.status !== "submitted") return job;
  try {
    const result = job.provider === "runway" ? await runwayPoll(job.providerJobId) : await lumaPoll(job.providerJobId);
    if (result.state === "running") {
      job.status = "running";
      job.digestSent = false;
      return saveJob(client, job);
    }
    if (result.state === "failed" || !result.url) {
      job.status = "fallback";
      job.error = result.error || "Generated video URL was empty";
      job.digestSent = false;
      return saveJob(client, job);
    }
    job.filePath = await downloadVideo(result.url, job.id);
    job.status = "ready";
    job.error = "";
    job.digestSent = false;
    return saveJob(client, job);
  } catch (error) {
    job.error = error instanceof Error ? error.message : "Video poll failed";
    return saveJob(client, job);
  }
}

export async function pollAiVideoJobs(client) {
  const open = await jobsByStatus(client, ["submitted", "running"]);
  const updated = [];
  for (const job of open) updated.push(publicJob(await refreshJob(client, job)));
  return {
    ok: true,
    polled: updated.length,
    ready: updated.filter((job) => job.status === "ready").length,
    running: updated.filter((job) => job.status === "running" || job.status === "submitted").length,
    jobs: updated,
  };
}

function publicJob(job) {
  return {
    id: job.id,
    dateKey: job.dateKey,
    productId: job.productId,
    region: job.region,
    status: job.status,
    provider: job.provider,
    headline: job.headline,
    voiceover: job.voiceover,
    caption: job.caption,
    prompt: job.prompt,
    scriptSource: job.scriptSource,
    pageUrl: job.pageUrl,
    fallbackVideoUrl: job.fallbackVideoUrl,
    videoUrl: job.status === "ready" ? signedFileUrl(job.id) : "",
    error: job.error,
    digestSent: job.digestSent,
  };
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function emailAiVideoDigest(client, deliver) {
  const today = await jobForDate(client, istDateKey());
  const pending = [];
  if (today && !today.digestSent) pending.push(today);
  const ready = await jobsByStatus(client, ["ready", "fallback"]);
  for (const job of ready) {
    if (!job.digestSent && !pending.some((item) => item.id === job.id)) pending.push(job);
  }
  if (!pending.length) return { ok: true, sent: false, reason: "No new video pack to email" };

  const to = process.env.LEAD_INBOX || "sales@cloudgentechnologies.com";
  const results = [];
  for (const job of pending) {
    const view = publicJob(job);
    const subject = `SmartPatrol AI video pack · ${view.dateKey} · ${view.productId}`;
    const text = [
      view.headline,
      "",
      `Status: ${view.status}`,
      `Provider: ${view.provider}`,
      `Region: ${view.region}`,
      `Voiceover: ${view.voiceover}`,
      `Caption: ${view.caption}`,
      `Page: ${view.pageUrl}`,
      view.videoUrl ? `Generated video: ${view.videoUrl}` : `Fallback campaign video: ${view.fallbackVideoUrl}`,
      view.error ? `Note: ${view.error}` : "",
      "",
      "Review the clip before posting. The existing campaign video remains the published fallback.",
    ]
      .filter(Boolean)
      .join("\n");
    const html = `<div style="font-family:Arial,sans-serif;color:#10233a">
      <h2>${escapeHtml(view.headline)}</h2>
      <p><strong>Status:</strong> ${escapeHtml(view.status)} · <strong>Provider:</strong> ${escapeHtml(view.provider)} · <strong>Region:</strong> ${escapeHtml(view.region)}</p>
      <p>${escapeHtml(view.voiceover)}</p>
      <p>${escapeHtml(view.caption)}</p>
      <p><a href="${escapeHtml(view.pageUrl)}">Product page</a></p>
      <p>${
        view.videoUrl
          ? `<a href="${escapeHtml(view.videoUrl)}">Download generated video</a>`
          : `<a href="${escapeHtml(view.fallbackVideoUrl)}">Open fallback campaign video</a>`
      }</p>
      ${view.error ? `<p>${escapeHtml(view.error)}</p>` : ""}
      <p>Review the clip before posting. The existing campaign video remains the published fallback.</p>
    </div>`;
    const mail = await deliver({ to, subject, text, html, kind: "ai-video", cc: true });
    if (mail.sent || mail.queued) {
      job.digestSent = true;
      await saveJob(client, job);
    }
    results.push({ id: job.id, status: job.status, mail });
  }
  return { ok: true, sent: results.some((item) => item.mail?.sent), jobs: results };
}

export async function aiVideoStatus(client) {
  const today = await jobForDate(client, istDateKey());
  return {
    ok: true,
    provider: selectedProvider() || "fallback",
    runwayConfigured: Boolean(runwayKey()),
    lumaConfigured: Boolean(lumaKey()),
    openaiConfigured: Boolean((process.env.OPENAI_API_KEY || "").trim()),
    today: today ? publicJob(today) : null,
  };
}

export async function serveAiVideoFile(req, res, url) {
  const match = url.pathname.match(/^\/ai-video-files\/([0-9a-f-]{36})\.mp4$/i);
  if (!match || req.method !== "GET") return false;
  const id = match[1];
  if (!validFileSignature(id, url.searchParams.get("exp"), url.searchParams.get("sig"))) {
    res.writeHead(403, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: "Invalid or expired video link" }));
    return true;
  }
  try {
    const bytes = await readFile(join(VIDEO_DIR, `${id}.mp4`));
    res.writeHead(200, {
      "content-type": "video/mp4",
      "content-length": bytes.length,
      "cache-control": "private, max-age=3600",
    });
    res.end(bytes);
  } catch {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: "Video file not found" }));
  }
  return true;
}

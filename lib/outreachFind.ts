/**
 * Daily finder for new public B2B contact emails.
 * Searches the web for security, facility, property, and corporate buyers,
 * then keeps only addresses that have never received outreach.
 */

import { OUTREACH_TARGET_CATALOG } from "@/lib/outreachTargetCatalog";
import { OUTREACH_PUBLIC_POOL } from "@/lib/outreachPublicPool";
import type { OutreachSegment } from "@/lib/outreachSegments";
import { SEO_COUNTRIES } from "@/lib/seoCountries";
import { isUnsafeOutboundRecipient } from "@/lib/spamGuard";
import { normalizeOutreachEmail } from "@/lib/outreachSentLedger";

export type FoundOutreachTarget = {
  email: string;
  organization: string;
  companyType: string;
  industry: string;
  region: string;
  country: string;
  website: string;
  contactName: string;
  source: "search" | "catalog" | "pool";
};

const QUERY_BANK = [
  "security management company contact email India",
  "security agency sales email Chennai",
  "facility management company contact email India",
  "property management company sales email India",
  "corporate security services contact email Mumbai",
  "security consultant contact email Bangalore",
  "facility management company email Singapore",
  "security services company contact email Malaysia",
  "property management company email Dubai",
  "facility management contact email UAE",
  "security company sales email United Kingdom",
  "facility management company contact email USA",
  "security guarding company email Australia",
  "integrated facility management email Qatar",
  "security services contact email South Africa",
  "property management company email Canada",
  "security company contact email Germany",
  "facility services sales email Saudi Arabia",
  "facility management company contact email Philippines",
  "security management company email Indonesia",
  "security consultant firm contact email UAE",
  "property management company contact email Singapore",
  "facility management company sales email Malaysia",
  "corporate security services email USA",
];

const AUDIENCE =
  /security (company|companies|services|service|agency|agencies|management|guarding)|guarding|facility management|facilities management|integrated facilit|property management|facility services/i;

const NOT_TARGET =
  /\/blog\/|\/guide\/|sales-guide|email template|cold email|cybersecurity|email security|job openings|email list|business list|lead list|buy leads|mailing list/i;

const CONSUMER_MAIL =
  /^(gmail\.com|yahoo\.com|yahoo\.co\.in|aol\.com|hotmail\.com|outlook\.com|live\.com|rediffmail\.com|icloud\.com|proton\.me|protonmail\.com)$/i;

const SKIP_LOCAL = /^(noreply|no-reply|donotreply|do-not-reply|privacy|abuse|postmaster|webmaster|mailer-daemon)$/i;
const SKIP_DOMAIN =
  /(sentry\.io|wixpress\.com|schema\.org|example\.|cloudgentechnologies\.com|google\.com|gstatic\.com|w3\.org|duckduckgo\.com|bing\.com|microsoft\.com)$/i;

function dayIndex(date: Date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const now = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor((now - start) / 86_400_000);
}

function queriesForDay(date: Date, segment: OutreachSegment) {
  const markets = SEO_COUNTRIES.filter((country) =>
    ["india", "apac", "emea", "us"].includes(country.region),
  );
  const start = dayIndex(date) % Math.max(markets.length, 1);
  const kinds = [
    "security company contact email",
    "facility management company contact email",
    "property management company sales email",
    "security services sales email",
  ];
  const picked: string[] = [
    `${segment.companyType.replaceAll("-", " ")} company contact email`,
    "security company contact email United States",
    "facility management company contact email United States",
    "property management company sales email United States",
    "security services contact email Canada",
    "facility management company email New York",
    "security company contact email California",
    "property management company email Texas",
    "security company contact email United Kingdom",
    "facility management company contact email United Kingdom",
    "security services contact email Germany",
    "facility management company email United Arab Emirates",
    "security company contact email Saudi Arabia",
    "property management company email South Africa",
    "facility services contact email France",
    "security guard company contact email Netherlands",
  ];
  const groups = ["us", "apac", "emea", "india"] as const;
  const byRegion = groups.map((region) =>
    markets.filter((country) => country.region === region),
  );
  const longest = Math.max(...byRegion.map((group) => group.length), 0);
  for (let i = 0; i < longest; i++) {
    for (let g = 0; g < byRegion.length; g++) {
      const group = byRegion[g]!;
      if (!group.length) continue;
      const country = group[(start + i) % group.length]!;
      picked.push(`${kinds[(i + g) % kinds.length]} ${country.name}`);
      picked.push(`security services company email ${country.name}`);
      picked.push(`security guard company contact email ${country.name}`);
      picked.push(`facility services contact email ${country.name}`);
    }
  }
  const bankStart = dayIndex(date) % QUERY_BANK.length;
  for (let i = 0; i < QUERY_BANK.length; i++) {
    picked.push(QUERY_BANK[(bankStart + i) % QUERY_BANK.length]!);
  }
  return [...new Set(picked)];
}

async function fetchText(url: string, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml",
      },
    });
    if (!response.ok && response.status !== 202) return "";
    const text = await response.text();
    return text.slice(0, 400_000);
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(value: string) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#64;", "@")
    .replaceAll("[at]", "@")
    .replaceAll("(at)", "@");
}

function emailsIn(html: string) {
  const text = decodeEntities(html)
    .replaceAll("\\u003e", " ")
    .replaceAll("\\u0022", " ")
    .replaceAll("\\u003c", " ")
    .replaceAll("%20", " ");
  const found = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
  return [...new Set(found.map((email) => normalizeOutreachEmail(email.replace(/\.$/, ""))))];
}

const THIRD_PARTY =
  /(google|facebook|linkedin|twitter|instagram|youtube|wix|wordpress|cloudflare|sentry|schema|w3\.org|gstatic|jquery|gravatar)/i;

function emailFitsHost(email: string, host: string) {
  const domain = (email.split("@")[1] || "").replace(/^www\./, "").toLowerCase();
  const page = host.replace(/^www\./, "").toLowerCase();
  const label = domain.split(".")[0] || "";
  const pageLabel = page.split(".")[0] || "";
  if (!label || !pageLabel) return false;
  return (
    domain === page ||
    page.endsWith(`.${domain}`) ||
    domain.endsWith(`.${page}`) ||
    page.includes(label) ||
    domain.includes(pageLabel)
  );
}

function usableEmail(email: string, pageHost?: string) {
  if (isUnsafeOutboundRecipient(email)) return false;
  const [local, domain] = email.split("@");
  if (!local || !domain) return false;
  if (!/^[a-z0-9][a-z0-9._+-]*$/i.test(local)) return false;
  if (/\.(gov|gov\.[a-z]{2})$/i.test(domain)) return false;
  if (/yellowpages|6wresearch|myanmaryellowpages/i.test(domain)) return false;
  if (/^(procurement|dpo|accounts|feedback|ecruiting|references)$/i.test(local)) return false;
  if (/^(press\.office|government\.relations)$/i.test(local)) return false;
  if (/\d{3,}/.test(local) || /www\./i.test(domain)) return false;
  if (SKIP_LOCAL.test(local) || /^example$/i.test(local)) return false;
  if (SKIP_DOMAIN.test(domain)) return false;
  if (THIRD_PARTY.test(domain)) return false;
  if (/\.(png|jpg|jpeg|gif|webp|svg|css|js)$/i.test(domain)) return false;
  if (
    /^(hr|jobs|careers|accounts|account|accounting|billing|invoice|privacy|employment|recruitment|recruiting|franchise|resume|cv|legal|payroll|media|press)$/i.test(
      local,
    ) ||
    /(recruit|payroll|accounting|billing|invoice|career|jobs|resume|privacy|legal)/i.test(
      local,
    )
  ) {
    return false;
  }
  if (/leadiq\.com|zoominfo\.com|apollo\.io|hunter\.io|rocketreach\.co/i.test(domain)) {
    return false;
  }
  if (CONSUMER_MAIL.test(domain)) return false;
  void pageHost;
  return true;
}

function resultUrls(html: string) {
  const urls: string[] = [];
  const patterns = [
    /uddg=([^&"]+)/g,
    /href="(https?:\/\/[^"]+)"/g,
    /href="\/url\?q=(https?:\/\/[^&"]+)/g,
  ];
  for (const pattern of patterns) {
    for (const match of html.matchAll(pattern)) {
      try {
        const raw = decodeURIComponent(match[1] || "");
        const url = new URL(raw);
        if (!/^https?:$/.test(url.protocol)) continue;
        if (/duckduckgo\.|bing\.com|google\.|youtube\.|facebook\.|linkedin\.|instagram\.|microsoft\.|office\.com|live\.com|msn\./i.test(url.hostname)) {
          continue;
        }
        urls.push(url.toString());
      } catch {
        // Ignore malformed result links.
      }
    }
  }
  return [...new Set(urls)].slice(0, 8);
}

function organizationFrom(html: string, host: string) {
  const title = html.match(/<title[^>]*>([^<]{3,80})<\/title>/i)?.[1]?.trim();
  if (title) return title.replace(/\s+/g, " ").slice(0, 80);
  return host.replace(/^www\./, "");
}

function countryForQuery(query: string) {
  const lower = query.toLowerCase();
  const matched = [...SEO_COUNTRIES]
    .sort((a, b) => b.name.length - a.name.length)
    .find((country) => lower.includes(country.name.toLowerCase()));
  if (matched) {
    return {
      country: matched.name,
      region: matched.region,
    };
  }
  if (/dubai|uae/i.test(query)) return { country: "United Arab Emirates", region: "emea" };
  if (/usa|united states|canada/i.test(query)) return { country: /canada/i.test(query) ? "Canada" : "United States", region: "us" };
  if (/india|chennai|mumbai|bangalore/i.test(query)) return { country: "India", region: "india" };
  return { country: "", region: "apac" };
}

async function searchPages(query: string) {
  const encoded = encodeURIComponent(query);
  const pages = await Promise.all([
    fetchText(`https://html.duckduckgo.com/html/?q=${encoded}`),
    fetchText(`https://www.bing.com/search?q=${encoded}`),
  ]);
  const urls = pages.flatMap((page) => resultUrls(page));
  const snippetEmails = pages.flatMap((page) =>
    emailsIn(page).filter((email) => usableEmail(email)),
  );
  return { urls: [...new Set(urls)].slice(0, 6), snippetEmails };
}

export async function findNewOutreachTargets(opts: {
  segment: OutreachSegment;
  sent: Set<string>;
  need: number;
  date?: Date;
}) {
  const date = opts.date || new Date();
  const found: FoundOutreachTarget[] = [];
  const seen = new Set<string>();

  const consider = (target: FoundOutreachTarget) => {
    const email = normalizeOutreachEmail(target.email);
    if (seen.has(email) || opts.sent.has(email)) return;
    if (!usableEmail(email)) return;
    seen.add(email);
    found.push({ ...target, email });
  };
  const collectLimit = Math.max(opts.need * 3, opts.need);

  const queries = queriesForDay(date, opts.segment);
  const deadline = Date.now() + 90_000;
  const batches: string[][] = [];
  let emptyBatches = 0;
  for (let i = 0; i < queries.length; i += 6) batches.push(queries.slice(i, i + 6));
  for (const batch of batches) {
    if (found.length >= collectLimit || Date.now() > deadline || emptyBatches >= 3) break;
    const beforeBatch = found.length;
    const searched = await Promise.all(
      batch.map(async (query) => ({ query, ...(await searchPages(query)) })),
    );
    for (const item of searched) {
      if (found.length >= collectLimit || Date.now() > deadline) break;
      const query = item.query;
      const urls = item.urls;
      const snippetEmails = item.snippetEmails;
    const place = countryForQuery(query);
    void snippetEmails;
    const pages = await Promise.all(
      urls.slice(0, 6).map(async (url) => ({ url, html: await fetchText(url, 3500) })),
    );
    for (const page of pages) {
      if (!page.html) continue;
      let host = "";
      let origin = "";
      try {
        const parsed = new URL(page.url);
        host = parsed.hostname;
        origin = parsed.origin;
      } catch {
        continue;
      }
      if (/contact-data|b2b-contact|\/directory|list-of-|list-facility/i.test(page.url)) {
        continue;
      }
      const pageText = `${page.url} ${page.html.slice(0, 30_000)}`;
      if (NOT_TARGET.test(pageText)) continue;
      if (!AUDIENCE.test(pageText)) continue;
      if (!/contact|enquir|get in touch|reach us|email us/i.test(pageText)) continue;
      const before = found.length;
      const takeEmails = (html: string, website: string) => {
        for (const email of emailsIn(html)) {
          if (!usableEmail(email, host)) continue;
          if (!emailFitsHost(email, host)) continue;
          consider({
            email,
            organization: organizationFrom(html, host),
            companyType: opts.segment.companyType,
            industry: opts.segment.industry,
            region: place.region,
            country: place.country,
            website,
            contactName: "Team",
            source: "search",
          });
        }
      };
      takeEmails(page.html, page.url);
      if (found.length === before && origin && Date.now() < deadline) {
        const extras = await Promise.all(
          ["/contact", "/contact-us", "/contactus"].map(async (path) => ({
            url: `${origin}${path}`,
            html: await fetchText(`${origin}${path}`, 3000),
          })),
        );
        for (const extra of extras) {
          if (extra.html) takeEmails(extra.html, extra.url);
        }
      }
    }
    }
    if (found.length === beforeBatch) emptyBatches += 1;
    else emptyBatches = 0;
  }

  const fallbackRegions = ["emea", "us", "apac", "india"];
  const fallbackRows: FoundOutreachTarget[] = [
    ...OUTREACH_TARGET_CATALOG.map((target) => ({
      email: target.email,
      organization: target.organization,
      companyType: target.companyType,
      industry: opts.segment.industry,
      region: target.region,
      country: target.country,
      website: target.website,
      contactName: target.contactName || "Team",
      source: "catalog" as const,
    })),
    ...OUTREACH_PUBLIC_POOL.filter((target) => !/^example@/i.test(target.email)).map((target) => ({
      email: target.email,
      organization: target.organization,
      companyType: target.companyType,
      industry: opts.segment.industry,
      region: target.region,
      country: target.country,
      website: target.website,
      contactName: target.contactName || "Team",
      source: "pool" as const,
    })),
  ];
  const fallbackBuckets = fallbackRegions.map((region) =>
    fallbackRows.filter((target) => (fallbackRegions.includes(target.region) ? target.region : "apac") === region),
  );
  let filled = true;
  while (found.length < collectLimit && filled) {
    filled = false;
    for (const group of fallbackBuckets) {
      if (found.length >= collectLimit) break;
      const target = group.shift();
      if (!target) continue;
      const before = found.length;
      consider(target);
      if (found.length > before) filled = true;
    }
  }

  const preferred = /^(sales|info|contact|enquiry|enquiries|bd|business|marketing|director|hello|office|admin|support)$/i;
  found.sort((a, b) => {
    const left = preferred.test(a.email.split("@")[0] || "") ? 0 : 1;
    const right = preferred.test(b.email.split("@")[0] || "") ? 0 : 1;
    return left - right;
  });
  const domains = new Set<string>();
  const uniqueCompanies = found.filter((target) => {
    const domain = target.email.split("@")[1] || target.email;
    if (domains.has(domain)) return false;
    domains.add(domain);
    return true;
  });
  const regionOrder = ["emea", "us", "apac", "india"];
  const buckets = new Map<string, FoundOutreachTarget[]>();
  for (const target of uniqueCompanies) {
    const key = regionOrder.includes(target.region) ? target.region : "apac";
    const list = buckets.get(key) || [];
    list.push(target);
    buckets.set(key, list);
  }
  const selected: FoundOutreachTarget[] = [];
  let added = true;
  while (selected.length < opts.need && added) {
    added = false;
    for (const region of regionOrder) {
      const next = buckets.get(region)?.shift();
      if (!next) continue;
      selected.push(next);
      added = true;
      if (selected.length >= opts.need) break;
    }
  }
  if (selected.length < opts.need) {
    const chosen = new Set(selected.map((target) => target.email));
    for (const target of found) {
      if (selected.length >= opts.need) break;
      if (chosen.has(target.email)) continue;
      chosen.add(target.email);
      selected.push(target);
    }
  }

  return {
    queries,
    found: selected.slice(0, Math.max(opts.need, 0)),
    searched: selected.length,
  };
}

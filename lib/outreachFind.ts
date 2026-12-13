/**
 * Daily finder for new public B2B contact emails.
 * Searches the web for security, facility, property, and corporate buyers,
 * then keeps only addresses that have never received outreach.
 */

import { OUTREACH_TARGET_CATALOG } from "@/lib/outreachTargetCatalog";
import type { OutreachSegment } from "@/lib/outreachSegments";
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
  source: "search" | "catalog";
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
  const start = dayIndex(date) % QUERY_BANK.length;
  const picked: string[] = [];
  for (let i = 0; i < 6; i++) {
    picked.push(QUERY_BANK[(start + i) % QUERY_BANK.length]!);
  }
  picked.unshift(
    `${segment.companyType.replaceAll("-", " ")} company contact email`,
    `${segment.companyType.replaceAll("-", " ")} ${segment.industry.replaceAll("-", " ")} sales email`,
  );
  return [...new Set(picked)].slice(0, 8);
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
  const text = decodeEntities(html);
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
  if (SKIP_LOCAL.test(local)) return false;
  if (SKIP_DOMAIN.test(domain)) return false;
  if (THIRD_PARTY.test(domain)) return false;
  if (/\.(png|jpg|jpeg|gif|webp|svg|css|js)$/i.test(domain)) return false;
  if (
    /^(hr|jobs|careers|accounts|account|billing|invoice|privacy|employment|recruitment|franchise|resume|cv)$/i.test(
      local,
    )
  ) {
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
        if (/duckduckgo\.|bing\.com|google\.|youtube\.|facebook\.|linkedin\.|instagram\./i.test(url.hostname)) {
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
  const pairs: Array<[RegExp, string, string]> = [
    [/india|chennai|mumbai|bangalore/i, "India", "india"],
    [/singapore/i, "Singapore", "apac"],
    [/malaysia/i, "Malaysia", "apac"],
    [/dubai|uae/i, "United Arab Emirates", "emea"],
    [/united kingdom/i, "United Kingdom", "emea"],
    [/usa|united states/i, "United States", "us"],
    [/australia/i, "Australia", "apac"],
    [/qatar/i, "Qatar", "emea"],
    [/south africa/i, "South Africa", "emea"],
    [/canada/i, "Canada", "us"],
    [/germany/i, "Germany", "emea"],
    [/saudi/i, "Saudi Arabia", "emea"],
    [/philippines/i, "Philippines", "apac"],
    [/indonesia/i, "Indonesia", "apac"],
  ];
  for (const [pattern, country, region] of pairs) {
    if (pattern.test(query)) return { country, region };
  }
  return { country: "India", region: "india" };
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
  const collectLimit = Math.max(opts.need * 4, opts.need);

  const queries = queriesForDay(date, opts.segment);
  const deadline = Date.now() + 28_000;
  const batches: string[][] = [];
  for (let i = 0; i < queries.length; i += 4) batches.push(queries.slice(i, i + 4));
  for (const batch of batches) {
    if (found.length >= collectLimit || Date.now() > deadline) break;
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
      urls.slice(0, 4).map(async (url) => ({ url, html: await fetchText(url, 3500) })),
    );
    for (const page of pages) {
      if (!page.html) continue;
      let host = "";
      try {
        host = new URL(page.url).hostname;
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
      for (const email of emailsIn(page.html)) {
        if (!usableEmail(email, host)) continue;
        if (!emailFitsHost(email, host)) continue;
        consider({
          email,
          organization: organizationFrom(page.html, host),
          companyType: opts.segment.companyType,
          industry: opts.segment.industry,
          region: place.region,
          country: place.country,
          website: page.url,
          contactName: "Team",
          source: "search",
        });
      }
    }
    }
  }

  if (found.length < collectLimit) {
    for (const target of OUTREACH_TARGET_CATALOG) {
      if (found.length >= collectLimit) break;
      consider({
        email: target.email,
        organization: target.organization,
        companyType: target.companyType,
        industry: opts.segment.industry,
        region: target.region,
        country: target.country,
        website: target.website,
        contactName: target.contactName || "Team",
        source: "catalog",
      });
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

  return {
    queries,
    found: uniqueCompanies.slice(0, Math.max(opts.need, 0)),
    searched: uniqueCompanies.length,
  };
}

/**
 * Competitor keyword research from public competitor pages.
 * Compares live titles, headings and descriptions with CloudGen keyword clusters.
 */

import { ALL_SEO_KEYWORDS } from "@/lib/seoKeywords";
import { sql } from "@/lib/db";

export type CompetitorPage = {
  name: string;
  url: string;
  ok: boolean;
  title: string;
  phrases: string[];
  overlap: string[];
  gaps: string[];
  error?: string;
};

export type CompetitorResearch = {
  checked: number;
  pages: CompetitorPage[];
  gaps: string[];
  notes: string[];
};

const COMPETITORS = [
  {
    name: "TrackTik",
    url: "https://www.trackforce.com/products/tracktik/security-guard-tour-system/",
  },
  {
    name: "Silvertrac",
    url: "https://www.trackforce.com/products/silvertrac/",
  },
  {
    name: "MyGate",
    url: "https://mygate.com/security/",
  },
  {
    name: "NoBrokerHood",
    url: "https://www.nobrokerhood.com/solutions/visitor-management-system",
  },
  {
    name: "ADDA",
    url: "https://ind.adda.io/visitor-management",
  },
] as const;

const STOP = new Set([
  "the",
  "and",
  "for",
  "with",
  "your",
  "from",
  "that",
  "this",
  "are",
  "you",
  "our",
  "into",
  "their",
  "have",
  "has",
  "can",
  "all",
  "more",
]);

const BUYER_PHRASE =
  /(visitor management|guard tour|guard patrol|security guard|checkpoint|boom barrier|\banpr\b|vehicle management|staff attendance|face biometric|society visitor|apartment visitor|gated communit)/i;

const BODY_PHRASES = [
  "visitor management system",
  "visitor management",
  "guard patrolling",
  "guard tour",
  "vehicle management",
  "boom barrier",
  "ANPR boom barrier",
  "ANPR vehicle",
  "staff attendance",
  "checkpoint scanning",
  "security guard management",
];

function decode(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function textOf(html: string, pattern: RegExp) {
  return [...html.matchAll(pattern)].map((match) => decode(match[1] || "")).filter(Boolean);
}

function blocked(html: string, status: number) {
  return (
    status === 403 ||
    status === 429 ||
    /Attention Required|you have been blocked|Just a moment/i.test(html)
  );
}

function phrasesFrom(html: string) {
  const title = textOf(html, /<title[^>]*>([\s\S]*?)<\/title>/gi)[0] || "";
  const description =
    decode(
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
        html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i)?.[1] ||
        "",
    ) || "";
  const headings = [
    ...textOf(html, /<h1[^>]*>([\s\S]*?)<\/h1>/gi),
    ...textOf(html, /<h2[^>]*>([\s\S]*?)<\/h2>/gi),
    ...textOf(html, /<h3[^>]*>([\s\S]*?)<\/h3>/gi),
  ];
  const headingPhrases = [title, description, ...headings]
    .flatMap((part) => part.split(/[|·•]/))
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter((part) => part.length >= 12 && part.length <= 90 && !part.endsWith("?"))
    .filter((part) => BUYER_PHRASE.test(part));
  const body = decode(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " "));
  const bodyPhrases = BODY_PHRASES.filter((phrase) =>
    new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(body),
  );
  return { title, phrases: [...new Set([...headingPhrases, ...bodyPhrases])].slice(0, 16) };
}

function tokens(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2 && !STOP.has(token));
}

function overlapsOurs(phrase: string) {
  const phraseTokens = new Set(tokens(phrase));
  return ALL_SEO_KEYWORDS.filter((keyword) => {
    const keyTokens = tokens(keyword);
    const hit = keyTokens.filter((token) => phraseTokens.has(token));
    return hit.length >= 2;
  }).slice(0, 4);
}

async function fetchCompetitor(name: string, url: string): Promise<CompetitorPage> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(20_000),
      redirect: "follow",
    });
    const html = await res.text();
    if (!res.ok || blocked(html, res.status)) {
      return {
        name,
        url,
        ok: false,
        title: "",
        phrases: [],
        overlap: [],
        gaps: [],
        error: blocked(html, res.status)
          ? `Blocked automated fetch (HTTP ${res.status})`
          : `HTTP ${res.status}`,
      };
    }
    const extracted = phrasesFrom(html);
    const overlap = extracted.phrases.flatMap((phrase) => overlapsOurs(phrase));
    const gaps = extracted.phrases.filter((phrase) => overlapsOurs(phrase).length === 0);
    return {
      name,
      url,
      ok: true,
      title: extracted.title,
      phrases: extracted.phrases,
      overlap: [...new Set(overlap)].slice(0, 8),
      gaps: [...new Set(gaps)].slice(0, 8),
    };
  } catch (err) {
    return {
      name,
      url,
      ok: false,
      title: "",
      phrases: [],
      overlap: [],
      gaps: [],
      error: err instanceof Error ? err.message : "fetch failed",
    };
  }
}

async function persist(pages: CompetitorPage[]) {
  const day = new Date().toISOString().slice(0, 10);
  for (const page of pages) {
    try {
      await sql(
        `INSERT INTO seo_competitor_snapshots (id, checked_on, competitor, url, title, phrases)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
        [
          crypto.randomUUID(),
          day,
          page.name,
          page.url,
          page.title,
          JSON.stringify({ phrases: page.phrases, overlap: page.overlap, gaps: page.gaps }),
        ],
      );
    } catch {
      // Research still returns when the database is unavailable.
    }
  }
}

export async function runCompetitorResearch(): Promise<CompetitorResearch> {
  const pages = await Promise.all(
    COMPETITORS.map((competitor) => fetchCompetitor(competitor.name, competitor.url)),
  );
  await persist(pages);
  const gaps = [...new Set(pages.flatMap((page) => page.gaps))].slice(0, 12);
  const blockedPages = pages.filter((page) => !page.ok).map((page) => page.name);
  const notes = [
    "Competitor phrases come from public product pages, not from a paid keyword database.",
  ];
  if (blockedPages.length) {
    notes.push(`Could not read ${blockedPages.join(", ")} from this server.`);
  }
  if (gaps.length) {
    notes.push(`${gaps.length} competitor phrase(s) are not covered by the CloudGen keyword clusters.`);
  }
  return {
    checked: pages.length,
    pages,
    gaps,
    notes,
  };
}

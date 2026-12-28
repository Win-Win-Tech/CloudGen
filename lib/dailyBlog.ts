import {
  BLOG_PIPELINE,
  blogDateKey,
  firstPipelineDate,
  parseBlogMeta,
  pipelineSolutionId,
  publishDailyBlogs,
  publishedBlogsFor,
} from "@/lib/blogPipeline/pipeline";
import { ensureBlogStore, persistBlogRow } from "@/lib/blogPipeline/store";
import {
  CAMPAIGN_SOLUTIONS,
  type CampaignSolutionId,
} from "@/lib/campaignSolutions";
import { sql } from "@/lib/db";
import type { BlogPost, SeoSection } from "@/lib/seo";
import { BLOG_POSTS } from "@/lib/seo";
import {
  countryKeywords,
  SEO_COUNTRIES,
  type SeoCountry,
} from "@/lib/seoCountries";
import {
  blogSlugForDay,
  getSolutionsCampaignPack,
  type SolutionsCampaignPack,
} from "@/lib/solutionsCampaignDaily";
import { site } from "@/lib/site";

export type DailyBlogRow = {
  id: string;
  slug: string;
  solution_id: string;
  region: string;
  title: string;
  description: string;
  date_key: string;
  reading_minutes: number;
  keywords_json: string;
  related_slugs_json: string;
  sections_json: string;
  facebook_post_id: string | null;
  youtube_video_id: string | null;
  campaign_theme: string | null;
  created_at: string;
  image_path?: string | null;
  image_alt?: string | null;
  pipeline?: string | null;
  meta_json?: string | null;
};

function parseJsonArray<T>(raw: string, fallback: T[]): T[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function rowToBlogPost(row: DailyBlogRow): BlogPost {
  const meta = row.pipeline === BLOG_PIPELINE ? parseBlogMeta(row.meta_json) : null;
  return {
    ...(row.image_path
      ? { image: { src: row.image_path, alt: row.image_alt || row.title } }
      : {}),
    ...(meta
      ? {
          editorial: {
            solutionId: pipelineSolutionId(row.solution_id),
            countrySlug: row.region,
            format: meta.format ?? "",
            takeaways: meta.takeaways ?? [],
            faqs: meta.faqs ?? [],
          },
        }
      : {}),
    slug: row.slug,
    title: row.title,
    description: row.description,
    date: row.date_key,
    readingMinutes: row.reading_minutes,
    keywords: parseJsonArray<string>(row.keywords_json, []),
    relatedSlugs: parseJsonArray<string>(row.related_slugs_json, []),
    sections: parseJsonArray<SeoSection>(row.sections_json, []),
  };
}

function solutionPhrase(solutionId: CampaignSolutionId): string {
  switch (solutionId) {
    case "face-attendance":
      return "face biometric attendance";
    case "qr-patrol":
      return "QR checkpoint guard tour";
    case "visitor":
      return "visitor management system";
    case "vehicle":
      return "ANPR boom barrier";
  }
}

function countrySolutionKeywords(
  solutionId: CampaignSolutionId,
  country: SeoCountry,
): string[] {
  const place = country.shortName;
  const phrase = solutionPhrase(solutionId);
  const base = countryKeywords(country);
  return Array.from(
    new Set([
      `${phrase} ${place}`,
      `${phrase} ${country.name}`,
      `${phrase} software ${place}`,
      ...base.slice(0, 8),
    ]),
  );
}

function buildSections(pack: SolutionsCampaignPack): SeoSection[] {
  const { solution, region, headline, body } = pack;
  return [
    {
      heading: headline,
      body: [
        body,
        `${solution.productName} (${solution.platform}) is part of ${site.product} by ${site.company} — built for ${region.markets}.`,
      ],
    },
    {
      heading: `Why ${region.geoLabel} buyers evaluate this module`,
      body: [
        `Security and facility teams across ${region.markets} want timestamped proof — not paper registers that fail under peak load or night-shift pressure.`,
        "Supervisors need exception alerts the same day; clients and auditors expect searchable logs after incidents.",
      ],
    },
    {
      heading: `How ${site.product} delivers ${solution.label}`,
      body: [
        `${solution.productName} runs on the Guards Android workflows with Ticket Complaints Tracking included on every Smart Patrol package.`,
        `Compare modules on Pricing, watch the campaign video, or book a demo to map ${solution.label.toLowerCase()} to your site SOPs.`,
      ],
    },
    {
      heading: "Rollout checklist",
      body: [
        "Pilot one site or gate lane first; expand once daily reviews are habit.",
        "Train field staff in under a week — scan, punch, or plate match must be faster than the old paper process.",
        "Share automated reports with property managers or end clients — not only internal SOC staff.",
        `Stack related modules next: ${solution.relatedSlugs
          .map((s) => s.replace(/-/g, " "))
          .join(", ")}.`,
      ],
    },
  ];
}

export function buildDailyBlogContent(pack: SolutionsCampaignPack): BlogPost {
  const keywords = countrySolutionKeywords(
    pack.solutionId,
    pack.region.country,
  );
  const title = `${pack.solution.label} for ${pack.region.country.name} — ${pack.dateKey}`;
  const description = `${pack.headline} ${pack.body}`.slice(0, 280);

  return {
    slug: pack.blogSlug,
    title,
    description,
    date: pack.dateKey,
    readingMinutes: 6,
    keywords,
    relatedSlugs: pack.solution.relatedSlugs,
    sections: buildSections(pack),
  };
}

export async function upsertDailyBlog(
  pack: SolutionsCampaignPack,
): Promise<BlogPost> {
  const post = buildDailyBlogContent(pack);
  const id = `daily_${pack.dateKey}_${pack.solutionId}`;

  await sql(
    `INSERT INTO daily_blog_posts (
      id, slug, solution_id, region, title, description, date_key,
      reading_minutes, keywords_json, related_slugs_json, sections_json,
      campaign_theme
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7,
      $8, $9, $10, $11,
      $12
    )
    ON CONFLICT (slug) DO UPDATE SET
      title = EXCLUDED.title,
      description = EXCLUDED.description,
      reading_minutes = EXCLUDED.reading_minutes,
      keywords_json = EXCLUDED.keywords_json,
      related_slugs_json = EXCLUDED.related_slugs_json,
      sections_json = EXCLUDED.sections_json,
      campaign_theme = EXCLUDED.campaign_theme`,
    [
      id,
      post.slug,
      pack.solutionId,
      pack.region.country.slug,
      post.title,
      post.description,
      post.date,
      post.readingMinutes,
      JSON.stringify(post.keywords),
      JSON.stringify(post.relatedSlugs),
      JSON.stringify(post.sections),
      pack.theme,
    ],
  );

  return post;
}

export async function attachDailyBlogSocialIds(opts: {
  slug: string;
  facebookPostId?: string;
  youtubeVideoId?: string;
}) {
  if (!opts.facebookPostId && !opts.youtubeVideoId) return;
  await sql(
    `UPDATE daily_blog_posts
     SET facebook_post_id = COALESCE($2, facebook_post_id),
         youtube_video_id = COALESCE($3, youtube_video_id)
     WHERE slug = $1`,
    [opts.slug, opts.facebookPostId ?? null, opts.youtubeVideoId ?? null],
  );
  await persistBlogRow(opts.slug);
}

export async function listDailyBlogPosts(limit = 90): Promise<BlogPost[]> {
  await ensureBlogStore();
  const rows = await sql<DailyBlogRow>(
    `SELECT * FROM daily_blog_posts
     ORDER BY date_key DESC, created_at DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map(rowToBlogPost);
}

export async function getDailyBlogPost(
  slug: string,
): Promise<BlogPost | undefined> {
  await ensureBlogStore();
  const rows = await sql<DailyBlogRow>(
    `SELECT * FROM daily_blog_posts WHERE slug = $1 LIMIT 1`,
    [slug],
  );
  const row = rows[0];
  return row ? rowToBlogPost(row) : undefined;
}

const DAILY_SLUG_RE =
  /^daily-(\d{4}-\d{2}-\d{2})-(face-attendance|qr-patrol|visitor|vehicle)-([a-z0-9-]+)$/;

/** Synthesize a daily post from the deterministic campaign pack (no DB required). */
export function synthesizeDailyBlogFromSlug(slug: string): BlogPost | undefined {
  const match = DAILY_SLUG_RE.exec(slug);
  if (!match) return undefined;
  const dateKey = match[1]!;
  const countrySlug = match[3]!;
  if (!SEO_COUNTRIES.some((c) => c.slug === countrySlug)) return undefined;
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const pack = getSolutionsCampaignPack(date);
  // Only serve the canonical solution/country for that calendar day.
  if (pack.blogSlug !== slug) return undefined;
  return buildDailyBlogContent(pack);
}

/** Legacy guides stop on the first day the blog pipeline published. */
export async function legacyBlogCutoff() {
  return (await firstPipelineDate().catch(() => null)) ?? blogDateKey();
}

/** Recent legacy daily guides from before the blog pipeline started. */
export function recentSynthesizedDailyBlogs(days = 28, before = blogDateKey()): BlogPost[] {
  const out: BlogPost[] = [];
  const start = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(
      Date.UTC(
        start.getUTCFullYear(),
        start.getUTCMonth(),
        start.getUTCDate() - i,
        12,
      ),
    );
    if (d.toISOString().slice(0, 10) >= before) continue;
    out.push(buildDailyBlogContent(getSolutionsCampaignPack(d)));
  }
  return out;
}

/** Where a legacy daily slug from the pipeline era should point. */
export async function legacyBlogRedirect(slug: string): Promise<string | null> {
  const match = DAILY_SLUG_RE.exec(slug);
  if (!match) return null;
  const dateKey = match[1]!;
  if (dateKey < (await legacyBlogCutoff())) return null;
  if (await getDailyBlogPost(slug).catch(() => undefined)) return null;
  const posts = await publishedBlogsFor(dateKey).catch(() => []);
  return posts[0] ? `/blog/${posts[0].slug}` : "/blog";
}

/** Static guides + auto daily posts (daily first when dates collide). */
export async function getAllBlogPosts(): Promise<BlogPost[]> {
  const daily = await listDailyBlogPosts(240).catch(() => [] as BlogPost[]);
  const synthesized = recentSynthesizedDailyBlogs(28, await legacyBlogCutoff());
  const bySlug = new Map<string, BlogPost>();
  for (const post of BLOG_POSTS) bySlug.set(post.slug, post);
  for (const post of synthesized) bySlug.set(post.slug, post);
  for (const post of daily) bySlug.set(post.slug, post);
  return [...bySlug.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export async function getBlogPostMerged(
  slug: string,
): Promise<BlogPost | undefined> {
  const daily = await getDailyBlogPost(slug).catch(() => undefined);
  if (daily) return daily;
  const synthesized = synthesizeDailyBlogFromSlug(slug);
  if (synthesized && synthesized.date < (await legacyBlogCutoff())) return synthesized;
  return BLOG_POSTS.find((p) => p.slug === slug);
}

/**
 * Return today's blog pipeline post, creating the day's posts if n8n has not.
 * With `fallbackAfterHourIst`, creation waits until that hour so n8n runs first.
 */
export async function ensureTodaysDailyBlog(
  date = new Date(),
  opts: { fallbackAfterHourIst?: number; source?: string } = {},
): Promise<BlogPost | undefined> {
  const dateKey = blogDateKey(date);
  let posts = await publishedBlogsFor(dateKey);
  if (!posts.length) {
    const istHour = new Date(date.getTime() + 330 * 60_000).getUTCHours();
    if (opts.fallbackAfterHourIst !== undefined && istHour < opts.fallbackAfterHourIst) {
      return undefined;
    }
    await publishDailyBlogs({ dateKey, source: opts.source ?? "website" });
    posts = await publishedBlogsFor(dateKey);
  }
  return posts[0] ? getDailyBlogPost(posts[0].slug) : undefined;
}

export function upcomingSequencePreview(days = 8) {
  const out: Array<{
    dateKey: string;
    solution: string;
    region: string;
    country: string;
    blogSlug: string;
  }> = [];
  const start = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i),
    );
    const pack = getSolutionsCampaignPack(d);
    out.push({
      dateKey: pack.dateKey,
      solution: pack.solution.label,
      region: pack.region.id,
      country: pack.region.country.shortName,
      blogSlug: blogSlugForDay(
        pack.dateKey,
        pack.solutionId,
        pack.region.country.slug,
      ),
    });
  }
  return out;
}

export function campaignCatalogSummary() {
  return {
    solutions: CAMPAIGN_SOLUTIONS.map((s) => ({
      id: s.id,
      label: s.label,
      productName: s.productName,
      campaignPath: s.campaignPath,
    })),
    countries: SEO_COUNTRIES.map((c) => ({
      slug: c.slug,
      name: c.name,
      region: c.region,
    })),
  };
}

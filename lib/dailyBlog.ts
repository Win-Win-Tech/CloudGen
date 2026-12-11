import {
  CAMPAIGN_REGIONS,
  CAMPAIGN_SOLUTIONS,
  type CampaignRegion,
  type CampaignSolutionId,
} from "@/lib/campaignSolutions";
import { sql } from "@/lib/db";
import type { BlogPost, SeoSection } from "@/lib/seo";
import { BLOG_POSTS } from "@/lib/seo";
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
  return {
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

function regionKeywords(
  solutionId: CampaignSolutionId,
  region: CampaignRegion,
): string[] {
  const map: Record<CampaignSolutionId, Record<CampaignRegion, string[]>> = {
    "face-attendance": {
      india: [
        "face biometric attendance software India",
        "geofence attendance app India",
        "security guard attendance app",
        "CCTV face attendance India",
      ],
      apac: [
        "face biometric attendance software Australia",
        "face recognition attendance app Malaysia",
        "geofence attendance app Singapore",
        "workforce attendance software APAC",
      ],
      emea: [
        "face biometric attendance software UAE",
        "face recognition attendance UK",
        "geofence attendance app Saudi Arabia",
        "security guard attendance system Europe",
      ],
      us: [
        "face recognition attendance software USA",
        "geofence attendance app USA",
        "security guard attendance system USA",
        "mobile face attendance USA",
      ],
    },
    "qr-patrol": {
      india: [
        "guard tour system India",
        "QR checkpoint patrol software",
        "security guard patrolling app",
        "QR code checkpoint scanning system",
      ],
      apac: [
        "guard tour system Malaysia",
        "guard tour system Singapore",
        "QR checkpoint patrol software Malaysia",
        "patrol management software APAC",
      ],
      emea: [
        "guard tour system UAE",
        "guard tour software Saudi Arabia",
        "QR checkpoint patrol Dubai",
        "guard tour system UK",
      ],
      us: [
        "best guard tour app USA",
        "QR checkpoint patrol software USA",
        "security guard patrolling app United States",
        "patrol management software USA",
      ],
    },
    visitor: {
      india: [
        "visitor management system India",
        "visitor management for society",
        "digital visitor pass software",
        "QR visitor pass India",
      ],
      apac: [
        "visitor management system Singapore",
        "condo visitor management Singapore",
        "digital visitor pass Malaysia",
        "visitor entry management software APAC",
      ],
      emea: [
        "visitor management system UAE",
        "visitor management software UK",
        "digital visitor pass Dubai",
        "office visitor management Europe",
      ],
      us: [
        "visitor management system USA",
        "office visitor management system USA",
        "digital visitor pass USA",
        "campus visitor management USA",
      ],
    },
    vehicle: {
      india: [
        "ANPR boom barrier India",
        "vehicle entry exit software",
        "CCTV ANPR vehicle management",
        "factory gate vehicle management",
      ],
      apac: [
        "ANPR boom barrier Malaysia",
        "vehicle entry exit software Singapore",
        "ANPR software Australia",
        "gate vehicle management APAC",
      ],
      emea: [
        "ANPR software Europe",
        "ANPR boom barrier Europe",
        "vehicle entry exit software UAE",
        "gate vehicle management UK",
      ],
      us: [
        "ANPR boom barrier USA",
        "vehicle entry exit software United States",
        "automatic number plate recognition software USA",
        "parking vehicle log software USA",
      ],
    },
  };
  return map[solutionId][region];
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
  const keywords = regionKeywords(pack.solutionId, pack.region.id);
  const title = `${pack.solution.label} for ${pack.region.geoLabel} — ${pack.dateKey}`;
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
      pack.region.id,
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
}

export async function listDailyBlogPosts(limit = 90): Promise<BlogPost[]> {
  const rows = await sql<DailyBlogRow>(
    `SELECT * FROM daily_blog_posts
     ORDER BY date_key DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map(rowToBlogPost);
}

export async function getDailyBlogPost(
  slug: string,
): Promise<BlogPost | undefined> {
  const rows = await sql<DailyBlogRow>(
    `SELECT * FROM daily_blog_posts WHERE slug = $1 LIMIT 1`,
    [slug],
  );
  const row = rows[0];
  return row ? rowToBlogPost(row) : undefined;
}

const DAILY_SLUG_RE =
  /^daily-(\d{4}-\d{2}-\d{2})-(face-attendance|qr-patrol|visitor|vehicle)-(india|apac|emea|us)$/;

/** Synthesize a daily post from the deterministic campaign pack (no DB required). */
export function synthesizeDailyBlogFromSlug(slug: string): BlogPost | undefined {
  const match = DAILY_SLUG_RE.exec(slug);
  if (!match) return undefined;
  const dateKey = match[1]!;
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const pack = getSolutionsCampaignPack(date);
  // Only serve the canonical solution/region for that calendar day.
  if (pack.blogSlug !== slug) return undefined;
  return buildDailyBlogContent(pack);
}

/** Recent deterministic daily guides (works even without DATABASE_URL). */
export function recentSynthesizedDailyBlogs(days = 28): BlogPost[] {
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
    out.push(buildDailyBlogContent(getSolutionsCampaignPack(d)));
  }
  return out;
}

/** Static guides + auto daily posts (daily first when dates collide). */
export async function getAllBlogPosts(): Promise<BlogPost[]> {
  const daily = await listDailyBlogPosts(120).catch(() => [] as BlogPost[]);
  const synthesized = recentSynthesizedDailyBlogs(28);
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
  if (synthesized) return synthesized;
  return BLOG_POSTS.find((p) => p.slug === slug);
}

/** Ensure today's post exists (safe to call from page renders / cron). */
export async function ensureTodaysDailyBlog(date = new Date()) {
  const pack = getSolutionsCampaignPack(date);
  try {
    return await upsertDailyBlog(pack);
  } catch {
    // Ephemeral / missing DB — still return deterministic content for SEO pages.
    return buildDailyBlogContent(pack);
  }
}

export function upcomingSequencePreview(days = 8) {
  const out: Array<{
    dateKey: string;
    solution: string;
    region: string;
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
      region: pack.region.label,
      blogSlug: blogSlugForDay(pack.dateKey, pack.solutionId, pack.region.id),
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
    regions: CAMPAIGN_REGIONS.map((r) => ({
      id: r.id,
      label: r.label,
      geoLabel: r.geoLabel,
    })),
  };
}

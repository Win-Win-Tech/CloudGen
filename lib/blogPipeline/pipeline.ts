import { applyAiDraft, blogAiConfigured, blogAiPrompt, writeWithAi } from "@/lib/blogPipeline/ai";
import { BLOG_MARKETS, getBlogMarket } from "@/lib/blogPipeline/markets";
import { nextBlogSlots, type BlogSlot, type PublishedRef } from "@/lib/blogPipeline/rotation";
import { BLOG_SOLUTIONS, getBlogSolution } from "@/lib/blogPipeline/solutions";
import {
  BLOG_FORMATS,
  buildEditorialDraft,
  countWords,
  maxSimilarity,
  sectionsText,
  type BlogDraft,
  type BlogFormat,
} from "@/lib/blogPipeline/writer";
import { ensureBlogStore, persistBlogRow } from "@/lib/blogPipeline/store";
import { sql } from "@/lib/db";
import { absoluteUrl, type SeoSection } from "@/lib/seo";

export const BLOG_PIPELINE = "n8n-daily";
const ID_PREFIX = "blog-";
const SIMILARITY_LIMIT = 0.35;

type Row = {
  slug: string;
  solution_id: string;
  region: string;
  title: string;
  date_key: string;
  sections_json: string;
  image_path: string | null;
  meta_json: string | null;
};

export type BlogMeta = {
  format?: BlogFormat;
  angleId?: string;
  takeaways?: string[];
  faqs?: Array<{ q: string; a: string }>;
  generator?: string;
  similarity?: number;
  source?: string;
  reported?: boolean;
};

export function pipelineSolutionId(stored: string) {
  return stored.startsWith(ID_PREFIX) ? stored.slice(ID_PREFIX.length) : stored;
}

export function parseBlogMeta(raw: string | null | undefined): BlogMeta {
  try {
    const parsed = JSON.parse(raw || "{}") as unknown;
    return parsed && typeof parsed === "object" ? (parsed as BlogMeta) : {};
  } catch {
    return {};
  }
}

function parseSections(raw: string): SeoSection[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SeoSection[]) : [];
  } catch {
    return [];
  }
}

/** Blog days follow the n8n schedule timezone. */
export function blogDateKey(date = new Date()) {
  return new Date(date.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export function dailyBlogCount(requested?: unknown) {
  const value = Number(requested ?? process.env.DAILY_BLOG_COUNT ?? 3);
  if (!Number.isFinite(value)) return 3;
  return Math.min(Math.max(Math.round(value), 1), 6);
}

async function history() {
  await ensureBlogStore();
  const rows = await sql<Row>(
    `SELECT slug, solution_id, region, title, date_key, '[]' AS sections_json, image_path, meta_json
     FROM daily_blog_posts WHERE pipeline = $1
     ORDER BY date_key ASC, created_at ASC, id ASC`,
    [BLOG_PIPELINE],
  );
  // Only recent posts are needed for similarity checks.
  const wanted = new Set(rows.slice(-20).map((r) => r.slug));
  const perSolution = new Map<string, number>();
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i]!;
    const n = perSolution.get(r.solution_id) ?? 0;
    if (n < 12) wanted.add(r.slug);
    perSolution.set(r.solution_id, n + 1);
  }
  if (!wanted.size) return rows;
  const bodies = await sql<{ slug: string; sections_json: string }>(
    `SELECT slug, sections_json FROM daily_blog_posts WHERE slug = ANY($1::text[])`,
    [[...wanted]],
  );
  const bySlug = new Map(bodies.map((b) => [b.slug, b.sections_json]));
  return rows.map((r) => ({ ...r, sections_json: bySlug.get(r.slug) ?? "[]" }));
}

function toRef(row: Row): PublishedRef {
  const meta = parseBlogMeta(row.meta_json);
  return {
    solutionId: pipelineSolutionId(row.solution_id),
    countrySlug: row.region,
    format: meta.format,
    angleId: meta.angleId,
  };
}

export type PlannedSlot = {
  solutionId: string;
  solution: string;
  countrySlug: string;
  country: string;
  region: string;
  format: BlogFormat;
  angleId: string;
};

function describeSlot(slot: BlogSlot): PlannedSlot {
  return {
    solutionId: slot.solution.id,
    solution: slot.solution.label,
    countrySlug: slot.market.slug,
    country: slot.market.name,
    region: slot.market.region,
    format: slot.format,
    angleId: slot.angleId,
  };
}

function restoreSlot(slot: Partial<PlannedSlot>): BlogSlot | null {
  const solution = getBlogSolution(String(slot.solutionId));
  const market = getBlogMarket(String(slot.countrySlug));
  const format = BLOG_FORMATS.find((f) => f === slot.format);
  const angle = solution?.angles.find((a) => a.id === slot.angleId);
  if (!solution || !market || !format || !angle) return null;
  return { solution, market, format, angleId: angle.id };
}

function coverage(rows: Row[]) {
  const pairs = new Set(rows.map((r) => `${r.solution_id}|${r.region}`));
  return {
    solutions: BLOG_SOLUTIONS.length,
    countries: BLOG_MARKETS.length,
    totalPairs: BLOG_SOLUTIONS.length * BLOG_MARKETS.length,
    publishedPairs: pairs.size,
    solutionsCovered: new Set(rows.map((r) => r.solution_id)).size,
    countriesCovered: new Set(rows.map((r) => r.region)).size,
  };
}

function summary(row: Row) {
  const meta = parseBlogMeta(row.meta_json);
  const solution = getBlogSolution(pipelineSolutionId(row.solution_id));
  const market = getBlogMarket(row.region);
  return {
    slug: row.slug,
    title: row.title,
    url: absoluteUrl(`/blog/${row.slug}`),
    imageUrl: row.image_path ? absoluteUrl(row.image_path) : null,
    solution: solution?.label ?? row.solution_id,
    country: market?.name ?? row.region,
    region: market?.region ?? "",
    format: meta.format ?? "",
    generator: meta.generator ?? "editorial",
    similarity: meta.similarity ?? null,
    words: countWords(parseSections(row.sections_json)),
  };
}

export async function planDailyBlogs(opts: { dateKey?: string; count?: unknown } = {}) {
  const dateKey = opts.dateKey ?? blogDateKey();
  const count = dailyBlogCount(opts.count);
  const rows = await history();
  const today = rows.filter((r) => r.date_key === dateKey);
  const remaining = Math.max(0, count - today.length);
  const slots = nextBlogSlots(
    rows.map(toRef),
    remaining,
    today.map((r) => pipelineSolutionId(r.solution_id)),
  );
  return {
    dateKey,
    count,
    published: today.map(summary),
    slots: slots.map(describeSlot),
    coverage: coverage(rows),
    aiConfigured: blogAiConfigured(),
  };
}

function comparisonTexts(rows: Row[], solutionId: string) {
  const recent = rows.slice(-20);
  const sameSolution = rows.filter((r) => pipelineSolutionId(r.solution_id) === solutionId).slice(-12);
  const unique = new Map([...recent, ...sameSolution].map((r) => [r.slug, r]));
  return [...unique.values()].map((r) => sectionsText(parseSections(r.sections_json)));
}

function bestEditorial(slot: BlogSlot, dateKey: string, others: string[]) {
  const angle = slot.solution.angles.find((a) => a.id === slot.angleId) ?? slot.solution.angles[0]!;
  let best: { draft: BlogDraft; score: number } | null = null;
  for (let variant = 0; variant < 6; variant++) {
    const draft = buildEditorialDraft({ solution: slot.solution, market: slot.market, dateKey, format: slot.format, angle, variant });
    const score = maxSimilarity(draft, others);
    if (!best || score < best.score) best = { draft, score };
    if (score < 0.15) break;
  }
  return best!;
}

export type ScoredDraft = BlogDraft & { similarity: number; aiPrompt?: { system: string; user: string } };

export async function draftDailyBlogs(opts: {
  dateKey?: string;
  count?: unknown;
  slots?: Partial<PlannedSlot>[];
  useAi?: boolean;
  includePrompt?: boolean;
}) {
  const plan = await planDailyBlogs(opts);
  const rows = await history();
  const requested = (opts.slots ?? []).map(restoreSlot).filter((s): s is BlogSlot => Boolean(s));
  const slots = (requested.length ? requested : plan.slots.map((s) => restoreSlot(s)!)).slice(0, plan.slots.length);
  const recentTitles = rows.slice(-15).map((r) => r.title);
  const drafts: ScoredDraft[] = [];

  for (const slot of slots) {
    const others = [...comparisonTexts(rows, slot.solution.id), ...drafts.map((d) => sectionsText(d.sections))];
    let { draft, score } = bestEditorial(slot, plan.dateKey, others);
    if (opts.useAi !== false && blogAiConfigured()) {
      const ai = await writeWithAi(draft, slot.solution, slot.market, [...drafts.map((d) => d.title), ...recentTitles]);
      if (ai) {
        const aiScore = maxSimilarity(ai, others);
        if (aiScore <= Math.max(score, SIMILARITY_LIMIT)) {
          draft = ai;
          score = aiScore;
        }
      }
    }
    drafts.push({
      ...draft,
      similarity: Number(score.toFixed(3)),
      ...(opts.includePrompt && draft.generator === "editorial"
        ? { aiPrompt: blogAiPrompt(draft, slot.solution, slot.market, recentTitles) }
        : {}),
    });
  }
  return { dateKey: plan.dateKey, published: plan.published, drafts, coverage: plan.coverage };
}

async function insertDraft(draft: BlogDraft, similarity: number, source: string) {
  const meta: BlogMeta = {
    format: draft.format,
    angleId: draft.angleId,
    takeaways: draft.takeaways,
    faqs: draft.faqs,
    generator: draft.generator,
    similarity,
    source,
  };
  const solutionId = `${ID_PREFIX}${draft.solutionId}`;
  const inserted = await sql<{ slug: string }>(
    `INSERT INTO daily_blog_posts (
      id, slug, solution_id, region, title, description, date_key,
      reading_minutes, keywords_json, related_slugs_json, sections_json,
      campaign_theme, image_path, image_alt, pipeline, meta_json
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    ON CONFLICT DO NOTHING
    RETURNING slug`,
    [
      `blog_${draft.dateKey}_${draft.solutionId}`,
      draft.slug,
      solutionId,
      draft.countrySlug,
      draft.title,
      draft.description,
      draft.dateKey,
      draft.readingMinutes,
      JSON.stringify(draft.keywords),
      JSON.stringify(draft.relatedSlugs),
      JSON.stringify(draft.sections),
      `${draft.format} · ${draft.angleId}`,
      draft.image.src,
      draft.image.alt,
      BLOG_PIPELINE,
      JSON.stringify(meta),
    ],
  );
  if (!inserted.length) return false;
  try {
    await persistBlogRow(draft.slug);
  } catch (err) {
    await sql(`DELETE FROM daily_blog_posts WHERE slug = $1`, [draft.slug]);
    throw err;
  }
  return true;
}

type IncomingDraft = Partial<BlogDraft> & { aiResponse?: unknown };

/** Publish drafts. Each draft is rebuilt from its slot so only known solutions, countries and images are stored. */
export async function publishDailyBlogs(opts: {
  dateKey?: string;
  count?: unknown;
  drafts?: IncomingDraft[];
  source?: string;
}) {
  const plan = await planDailyBlogs(opts);
  const source = opts.source || "n8n";
  const rows = await history();
  const incoming: IncomingDraft[] = opts.drafts?.length
    ? opts.drafts
    : (await draftDailyBlogs(opts)).drafts;
  const taken = new Set(rows.filter((r) => r.date_key === plan.dateKey).map((r) => pipelineSolutionId(r.solution_id)));
  const created: string[] = [];
  const skipped: Array<{ solutionId?: string; reason: string }> = [];
  const accepted: string[] = [];

  for (const item of incoming) {
    if (created.length >= plan.slots.length) break;
    const slot = restoreSlot(item);
    if (!slot) {
      skipped.push({ solutionId: item.solutionId, reason: "unknown solution, country or format" });
      continue;
    }
    if (taken.has(slot.solution.id)) {
      skipped.push({ solutionId: slot.solution.id, reason: "solution already published today" });
      continue;
    }
    const others = [...comparisonTexts(rows, slot.solution.id), ...accepted];
    const base = bestEditorial(slot, plan.dateKey, others);
    let draft = base.draft;
    let score = base.score;

    const candidate =
      item.aiResponse !== undefined
        ? applyAiDraft(base.draft, item.aiResponse)
        : item.generator === "openai"
          ? applyAiDraft(base.draft, item)
          : null;
    if (candidate) {
      const candidateScore = maxSimilarity(candidate, others);
      if (candidateScore <= Math.max(score, SIMILARITY_LIMIT)) {
        draft = candidate;
        score = candidateScore;
      }
    } else if (item.generator === "editorial" && item.sections?.length) {
      // Keep the exact editorial variant that was drafted.
      const angle = slot.solution.angles.find((a) => a.id === slot.angleId)!;
      for (let variant = 0; variant < 6; variant++) {
        const v = buildEditorialDraft({ solution: slot.solution, market: slot.market, dateKey: plan.dateKey, format: slot.format, angle, variant });
        if (v.title === item.title && sectionsText(v.sections) === sectionsText(item.sections)) {
          draft = v;
          score = maxSimilarity(v, others);
          break;
        }
      }
    }

    if (await insertDraft(draft, Number(score.toFixed(3)), source)) {
      created.push(draft.slug);
      taken.add(slot.solution.id);
      accepted.push(sectionsText(draft.sections));
    } else {
      skipped.push({ solutionId: slot.solution.id, reason: "already exists" });
    }
  }

  const after = await history();
  return {
    dateKey: plan.dateKey,
    created: created.length,
    skipped,
    posts: after.filter((r) => r.date_key === plan.dateKey).map(summary),
    coverage: coverage(after),
  };
}

export async function publishedBlogsFor(dateKey = blogDateKey()) {
  await ensureBlogStore();
  const rows = await sql<Row>(
    `SELECT slug, solution_id, region, title, date_key, sections_json, image_path, meta_json
     FROM daily_blog_posts WHERE pipeline = $1 AND date_key = $2
     ORDER BY created_at ASC, id ASC`,
    [BLOG_PIPELINE, dateKey],
  );
  return rows.map((r) => ({ ...summary(r), meta: parseBlogMeta(r.meta_json) }));
}

export async function markBlogsReported(dateKey: string) {
  const rows = await sql<{ slug: string; meta_json: string }>(
    `SELECT slug, meta_json FROM daily_blog_posts WHERE pipeline = $1 AND date_key = $2`,
    [BLOG_PIPELINE, dateKey],
  );
  for (const row of rows) {
    await sql(`UPDATE daily_blog_posts SET meta_json = $2 WHERE slug = $1`, [
      row.slug,
      JSON.stringify({ ...parseBlogMeta(row.meta_json), reported: true }),
    ]);
    await persistBlogRow(row.slug);
  }
}

export async function firstPipelineDate() {
  await ensureBlogStore();
  const rows = await sql<{ first: string | null }>(
    `SELECT MIN(date_key) AS first FROM daily_blog_posts WHERE pipeline = $1`,
    [BLOG_PIPELINE],
  );
  return rows[0]?.first ?? null;
}

export async function blogPipelineStatus() {
  const rows = await history();
  return {
    coverage: coverage(rows),
    recent: rows.slice(-10).reverse().map(summary),
    upcoming: nextBlogSlots(rows.map(toRef), 6).map(describeSlot),
    aiConfigured: blogAiConfigured(),
  };
}

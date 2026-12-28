import { ensureTodaysDailyBlog } from "@/lib/dailyBlog";
import type { GscDailyReport, GscQueryPageRow } from "@/lib/gscReport";
import type { SeoIssue } from "@/lib/seoTechnical";

export type ContentPlan = {
  dailyBlog: { slug?: string; title?: string; error?: string };
  strikingDistance: GscQueryPageRow[];
  cannibalization: Array<{ query: string; pages: string[] }>;
  suggestions: string[];
  issues: SeoIssue[];
};

function strikingDistance(rows: GscQueryPageRow[]) {
  return rows
    .filter((row) => row.impressions >= 20 && row.position >= 8 && row.position <= 20)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 20);
}

function cannibalization(rows: GscQueryPageRow[]) {
  const byQuery = new Map<string, GscQueryPageRow[]>();
  for (const row of rows) {
    const list = byQuery.get(row.query) || [];
    list.push(row);
    byQuery.set(row.query, list);
  }
  const out: Array<{ query: string; pages: string[] }> = [];
  for (const [query, list] of byQuery) {
    const pages = [...new Set(list.map((row) => row.page))];
    if (pages.length < 2) continue;
    if (list.every((row) => row.impressions < 10)) continue;
    out.push({ query, pages: pages.slice(0, 4) });
  }
  return out.slice(0, 15);
}

async function aiSuggestions(rows: GscQueryPageRow[]) {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key || !rows.length) return [] as string[];
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const prompt = rows
    .slice(0, 8)
    .map(
      (row) =>
        `${row.query} | page ${row.page} | pos ${row.position.toFixed(1)} | impr ${row.impressions}`,
    )
    .join("\n");
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "You improve SmartPatrol / CloudGen SEO. Reply with up to 6 short actions. Do not invent rankings or traffic.",
          },
          {
            role: "user",
            content: `These Search Console queries sit just off page one. Suggest title, H1 or internal-link improvements:\n${prompt}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return (json.choices?.[0]?.message?.content || "")
      .split("\n")
      .map((line) => line.replace(/^\s*[-*\d.]+\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 6);
  } catch {
    return [];
  }
}

export async function runContentOptimization(
  gsc: GscDailyReport | null,
): Promise<ContentPlan> {
  const issues: SeoIssue[] = [];
  let dailyBlog: ContentPlan["dailyBlog"] = {};
  try {
    const post = await ensureTodaysDailyBlog(new Date(), { source: "seo-pipeline" });
    dailyBlog = post
      ? { slug: post.slug, title: post.title }
      : { error: "daily blog was not created" };
  } catch (err) {
    dailyBlog = {
      error: err instanceof Error ? err.message : "daily blog failed",
    };
    issues.push({
      url: "/blog",
      code: "daily_blog_failed",
      detail: dailyBlog.error || "daily blog failed",
      autoFixed: false,
      objective: "content",
    });
  }

  const queryPages = gsc?.focusQueryPages?.length
    ? gsc.focusQueryPages
    : [];
  const striking = strikingDistance(queryPages);
  const cannibal = cannibalization(queryPages);
  for (const row of cannibal) {
    issues.push({
      url: row.pages[0] || "/",
      code: "keyword_cannibalization",
      detail: `"${row.query}" ranks on ${row.pages.length} pages`,
      autoFixed: false,
      objective: "content",
    });
  }

  const suggestions = await aiSuggestions(striking);
  if (!process.env.OPENAI_API_KEY?.trim()) {
    suggestions.push(
      "Set OPENAI_API_KEY on the website to generate title and internal-link suggestions from Search Console.",
    );
  }

  return {
    dailyBlog,
    strikingDistance: striking,
    cannibalization: cannibal,
    suggestions,
    issues,
  };
}

import type { SeoSection } from "@/lib/seo";
import { site } from "@/lib/site";
import { INDUSTRY_LABEL, type BlogMarket } from "@/lib/blogPipeline/markets";
import type { BlogSolution } from "@/lib/blogPipeline/solutions";
import { FORMAT_LABEL, readingMinutesFor, type BlogDraft } from "@/lib/blogPipeline/writer";

export function blogAiConfigured() {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export function blogAiPrompt(draft: BlogDraft, s: BlogSolution, m: BlogMarket, avoidTitles: string[]) {
  const facts = {
    solution: s.product,
    summary: s.summary,
    capabilities: s.capabilities,
    faqs: s.faqs,
    pricing: s.quoteOnly ? "Quote-only, scoped per site." : "See the published pricing page. Do not state prices.",
    country: m.name,
    cities: m.hubs,
    industries: m.industries.map((i) => INDUSTRY_LABEL[i].plural),
    localContext: m.note,
    privacyLaw: m.privacy ?? "local data protection rules",
    dataNote: s.dataNote,
    angle: s.angles.find((a) => a.id === draft.angleId),
    format: FORMAT_LABEL[draft.format],
  };
  return {
    system: `You are a senior B2B editor writing for ${site.company}'s ${site.product} blog. Write clear, professional, specific articles for operations and security leaders. Use only the product facts provided. Never invent statistics, customer names, testimonials, certifications, integrations, prices or legal requirements. Do not claim the product guarantees legal compliance. Reply with JSON only.`,
    user: [
      `Write a ${FORMAT_LABEL[draft.format].toLowerCase()} article of 700-1000 words.`,
      `Facts: ${JSON.stringify(facts)}`,
      `Avoid repeating these recent titles or their framing: ${JSON.stringify(avoidTitles.slice(0, 15))}`,
      `Return JSON: {"title": string (max 90 chars, include the country), "description": string (max 160 chars), "takeaways": [3 strings], "sections": [{"heading": string, "body": [paragraph strings]}] (5-7 sections), "faqs": [{"q": string, "a": string}] (3 items)}`,
    ].join("\n\n"),
  };
}

const PRICE_RE = /(?:[$₹€£¥]\s?\d)|(?:\b(?:USD|INR|EUR|GBP|AED)\s?\d)/i;

function str(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Validate an AI response and merge it into the editorial draft. */
export function applyAiDraft(draft: BlogDraft, raw: unknown): BlogDraft | null {
  let data = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    } catch {
      return null;
    }
  }
  if (!data || typeof data !== "object") return null;
  const o = data as Record<string, unknown>;
  const title = str(o.title, 110);
  const description = str(o.description, 170);
  const sections: SeoSection[] = Array.isArray(o.sections)
    ? o.sections
        .map((x) => {
          const sec = (x ?? {}) as Record<string, unknown>;
          return {
            heading: str(sec.heading, 120),
            body: Array.isArray(sec.body) ? sec.body.map((b) => str(b, 1600)).filter(Boolean) : [],
          };
        })
        .filter((x) => x.heading && x.body.length)
        .slice(0, 8)
    : [];
  const takeaways = Array.isArray(o.takeaways) ? o.takeaways.map((t) => str(t, 220)).filter(Boolean).slice(0, 4) : [];
  const faqs = Array.isArray(o.faqs)
    ? o.faqs
        .map((f) => {
          const r = (f ?? {}) as Record<string, unknown>;
          return { q: str(r.q, 200), a: str(r.a, 700) };
        })
        .filter((f) => f.q && f.a)
        .slice(0, 4)
    : [];
  const text = [title, description, ...takeaways, ...sections.flatMap((x) => x.body), ...faqs.map((f) => f.a)].join(" ");
  if (title.length < 20 || description.length < 50 || sections.length < 4) return null;
  if (text.split(/\s+/).length < 450 || PRICE_RE.test(text)) return null;
  return {
    ...draft,
    title,
    description,
    sections,
    takeaways: takeaways.length ? takeaways : draft.takeaways,
    faqs: faqs.length ? faqs : draft.faqs,
    readingMinutes: readingMinutesFor(sections),
    generator: "openai",
  };
}

export async function writeWithAi(draft: BlogDraft, s: BlogSolution, m: BlogMarket, avoidTitles: string[]) {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  const prompt = blogAiPrompt(draft, s, m, avoidTitles);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
        temperature: 0.8,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user },
        ],
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return applyAiDraft(draft, json.choices?.[0]?.message?.content ?? "");
  } catch {
    return null;
  }
}

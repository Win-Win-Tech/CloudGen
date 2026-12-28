import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  blogDateKey,
  blogPipelineStatus,
  draftDailyBlogs,
  markBlogsReported,
  planDailyBlogs,
  publishDailyBlogs,
  publishedBlogsFor,
  type PlannedSlot,
} from "@/lib/blogPipeline/pipeline";
import type { BlogDraft } from "@/lib/blogPipeline/writer";
import { pingIndexNow } from "@/lib/indexNow";
import { dailyDigestRecipients, dailyEmailCc, mailConfigured, sendSimpleEmail } from "@/lib/mail";
import { site } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") || "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

type Body = {
  step?: string;
  count?: number;
  source?: string;
  slots?: Partial<PlannedSlot>[];
  drafts?: Array<Partial<BlogDraft> & { aiResponse?: unknown }>;
  includePrompt?: boolean;
  useAi?: boolean;
  created?: number;
};

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

async function check(url: string) {
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    return { status: res.status, type: res.headers.get("content-type") || "" };
  } catch {
    return { status: 0, type: "" };
  }
}

async function verify(origin: string) {
  const posts = await publishedBlogsFor();
  const results = await Promise.all(
    posts.map(async (post) => {
      const page = await check(`${origin}/blog/${post.slug}`);
      const imagePath = post.imageUrl ? new URL(post.imageUrl).pathname : "";
      const image = imagePath ? await check(`${origin}${imagePath}`) : { status: 0, type: "" };
      const pageOk = page.status === 200;
      const imageOk = image.status === 200 && image.type.startsWith("image/");
      return { slug: post.slug, url: post.url, pageStatus: page.status, imageStatus: image.status, ok: pageOk && imageOk };
    }),
  );
  return { ok: results.length > 0 && results.every((r) => r.ok), results };
}

async function report(origin: string, created: number) {
  const dateKey = blogDateKey();
  const posts = await publishedBlogsFor(dateKey);
  const verification = await verify(origin);
  const indexNow =
    created > 0
      ? await pingIndexNow(posts.map((p) => p.url)).catch((err: unknown) => ({
          ok: false,
          error: err instanceof Error ? err.message : "IndexNow failed",
        }))
      : { ok: true, skipped: true };

  let mail: { sent: boolean; provider?: string; reason?: string } = { sent: false, reason: "already reported" };
  if (posts.length && posts.some((p) => !p.meta.reported)) {
    if (!mailConfigured()) {
      mail = { sent: false, reason: "mail not configured" };
    } else {
      const status = await blogPipelineStatus();
      const c = status.coverage;
      const lines = posts.map(
        (p) => `${p.title}\n${p.solution} · ${p.country} (${p.region}) · ${p.words} words · ${p.generator}\n${p.url}`,
      );
      const coverageLine = `Coverage: ${c.publishedPairs}/${c.totalPairs} solution-country pairs, ${c.solutionsCovered}/${c.solutions} solutions, ${c.countriesCovered}/${c.countries} countries.`;
      const result = await sendSimpleEmail({
        to: dailyDigestRecipients(process.env.BLOG_DIGEST_TO),
        cc: dailyEmailCc(),
        subject: `SmartPatrol daily blog ${dateKey}: ${posts.length} post${posts.length === 1 ? "" : "s"} published`,
        text: [...lines, coverageLine, `Live check: ${verification.ok ? "passed" : "needs attention"}`].join("\n\n"),
        html: `${posts
          .map(
            (p) => `<div style="margin:0 0 20px;font-family:Arial,sans-serif">${
              p.imageUrl ? `<img src="${escapeHtml(p.imageUrl)}" width="480" alt="" style="max-width:100%;border-radius:8px">` : ""
            }<p style="margin:8px 0 2px;font-weight:bold"><a href="${escapeHtml(p.url)}">${escapeHtml(p.title)}</a></p><p style="margin:0;color:#5c6b7a;font-size:13px">${escapeHtml(
              `${p.solution} · ${p.country} (${p.region}) · ${p.words} words`,
            )}</p></div>`,
          )
          .join("")}<p style="font-family:Arial,sans-serif;font-size:13px">${escapeHtml(coverageLine)}</p>`,
      }).catch(() => ({ sent: false, provider: "error" }));
      mail = { sent: result.sent, provider: result.provider };
      if (result.sent) await markBlogsReported(dateKey);
    }
  }
  return { dateKey, verification, indexNow, mail };
}

function originOf(req: Request) {
  return process.env.NODE_ENV === "production" ? site.url.replace(/\/$/, "") : new URL(req.url).origin;
}

/**
 * Daily blog pipeline driven by n8n.
 * POST /api/cron/blog-daily  { step: "plan" | "draft" | "publish" | "verify" | "report" | "status" | "run" }
 * Authorization: Bearer <CRON_SECRET>
 */
export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Body;
  const step = body.step || "run";
  const origin = originOf(req);
  try {
    switch (step) {
      case "plan":
        return NextResponse.json({ ok: true, step, ...(await planDailyBlogs({ count: body.count })) });
      case "draft":
        return NextResponse.json({
          ok: true,
          step,
          ...(await draftDailyBlogs({
            count: body.count,
            slots: Array.isArray(body.slots) ? body.slots : undefined,
            includePrompt: body.includePrompt === true,
            useAi: body.useAi !== false,
          })),
        });
      case "publish":
        return NextResponse.json({
          ok: true,
          step,
          ...(await publishDailyBlogs({
            count: body.count,
            drafts: Array.isArray(body.drafts) ? body.drafts : undefined,
            source: body.source,
          })),
        });
      case "verify":
        return NextResponse.json({ step, ...(await verify(origin)) });
      case "report":
        return NextResponse.json({ ok: true, step, ...(await report(origin, Number(body.created) || 0)) });
      case "status":
        return NextResponse.json({ ok: true, step, ...(await blogPipelineStatus()) });
      case "run": {
        const published = await publishDailyBlogs({ count: body.count, source: body.source });
        return NextResponse.json({ ok: true, step, ...published, report: await report(origin, published.created) });
      }
      default:
        return NextResponse.json({ ok: false, error: `Unknown step: ${step}` }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json(
      { ok: false, step, error: err instanceof Error ? err.message : "blog pipeline failed" },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ ok: true, step: "status", ...(await blogPipelineStatus()) });
}

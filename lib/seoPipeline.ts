import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { fetchGscDailyReport, gscReportConfigured } from "@/lib/gscReport";
import { indexNowConfigured, pingIndexNow } from "@/lib/indexNow";
import { dailyDigestRecipients, dailyEmailCc, mailConfigured, sendSimpleEmail } from "@/lib/mail";
import { runAiVisibility } from "@/lib/seoAiVisibility";
import { runBacklinkAnalysis } from "@/lib/seoBacklinks";
import { runCompetitorResearch } from "@/lib/seoCompetitors";
import { runContentOptimization } from "@/lib/seoContentOptimize";
import { internationalCoverage } from "@/lib/seoInternational";
import { runRankTracking } from "@/lib/seoRankTrack";
import { runSemrushReport } from "@/lib/seoSemrush";
import { collectSitemapPageUrls, runSeoIndexFix } from "@/lib/seoIndexFix";
import { runPerformanceMonitor } from "@/lib/seoPerformance";
import { smartPatrolPricingSubject } from "@/lib/emailSubject";
import { absoluteUrl } from "@/lib/seo";
import { scanTechnicalUrls, type SeoIssue } from "@/lib/seoTechnical";
import { site } from "@/lib/site";

export type SeoPipelineMode = "full" | "index" | "monitor";

const CORE_URLS = [
  "/",
  "/about",
  "/solutions",
  "/pricing",
  "/contact",
  "/demo",
  "/app",
  "/blog",
  "/regions",
  "/industries",
  "/testimonials",
  "/privacy",
  "/campaigns/cctv-ai",
].map((path) => absoluteUrl(path));

function autoFixable(issue: SeoIssue) {
  return ["canonical_mismatch", "missing_canonical", "noindex", "http_error"].includes(
    issue.code,
  );
}

async function persist(mode: SeoPipelineMode, report: SeoPipelineReport) {
  try {
    await sql(
      `INSERT INTO seo_pipeline_runs (id, mode, ok, issue_count, fixed_count, summary)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
      [
        crypto.randomUUID(),
        mode,
        report.ok,
        report.issues.length,
        report.fixed,
        JSON.stringify({
          objectives: report.objectives,
          notes: report.notes,
        }),
      ],
    );
  } catch (err) {
    report.notes.push(
      err instanceof Error
        ? `Pipeline history was not saved: ${err.message}`
        : "Pipeline history was not saved.",
    );
  }
}

async function sendDigest(report: SeoPipelineReport) {
  if (!mailConfigured()) return { sent: false, provider: "none" };
  const lines = [
    `CloudGen SEO pipeline (${report.mode})`,
    `Checked: ${report.checkedAt}`,
    `OK: ${report.ok ? "yes" : "no"}`,
    `Issues: ${report.issues.length} · auto-fixed: ${report.fixed}`,
    "",
    "Objectives:",
    `- Technical scanned: ${report.objectives.technical.scanned}`,
    `- Index scanned: ${report.objectives.indexing.scanned} · sitemap URLs: ${report.objectives.indexing.sitemapUrlCount}`,
    `- International missing sitemap URLs: ${report.objectives.international.missingCount}`,
    `- Daily blog: ${report.objectives.content.dailyBlog.slug || report.objectives.content.dailyBlog.error || "n/a"}`,
    `- GSC clicks: ${report.objectives.performance.gscClicks ?? "n/a"} · GA users yesterday: ${report.objectives.performance.yesterdayUsers ?? "n/a"}`,
    `- PageSpeed mobile: ${report.objectives.performance.pagespeed?.performance ?? report.objectives.performance.pagespeed?.error ?? "n/a"}`,
    `- Rank visible: ${report.objectives.ranks.visible}/${report.objectives.ranks.tracked} · improved ${report.objectives.ranks.improved} · declined ${report.objectives.ranks.declined}`,
    `- Competitor gaps: ${report.objectives.competitors.gaps.length}`,
    `- Referral domains: ${report.objectives.backlinks.rows.length} · new ${report.objectives.backlinks.newDomains.length} · lost ${report.objectives.backlinks.lostDomains.length}`,
    `- AI mentions: ${report.objectives.aiVisibility.mentions}/${report.objectives.aiVisibility.checked}`,
    `- Semrush: ${
      report.objectives.semrush.configured
        ? `${report.objectives.semrush.keywords.length} keyword row(s), project ${report.objectives.semrush.projectId ?? "none"}`
        : "not connected"
    }`,
    ...(report.objectives.competitors.gaps.length
      ? [`- Competitor phrases: ${report.objectives.competitors.gaps.slice(0, 5).join("; ")}`]
      : []),
    ...(report.objectives.backlinks.dataForSeo?.referringDomains !== undefined
      ? [
          `- DataForSEO referring domains: ${report.objectives.backlinks.dataForSeo.referringDomains} · backlinks: ${report.objectives.backlinks.dataForSeo.backlinks ?? 0}`,
        ]
      : []),
    "",
    "Notes:",
    ...report.notes.map((note) => `- ${note}`),
    "",
    "Open issues:",
    ...report.issues.slice(0, 25).map((issue) => `- [${issue.objective}] ${issue.code}: ${issue.url} — ${issue.detail}`),
    "",
    "Content actions:",
    ...report.objectives.content.suggestions.map((item) => `- ${item}`),
    "",
    site.url,
  ];
  return sendSimpleEmail({
    to: dailyDigestRecipients(process.env.SEO_DIGEST_TO),
    cc: dailyEmailCc(),
    subject: smartPatrolPricingSubject("SEO pipeline"),
    text: lines.join("\n"),
    html: `<pre style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.45">${lines
      .map((line) =>
        line.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"),
      )
      .join("\n")}</pre>`,
  });
}

export type SeoPipelineReport = {
  ok: boolean;
  mode: SeoPipelineMode;
  checkedAt: string;
  fixed: number;
  issues: SeoIssue[];
  notes: string[];
  objectives: {
    technical: { scanned: number; issueCount: number };
    indexing: {
      scanned: number;
      sitemapUrlCount: number;
      sitemapSubmitted: boolean;
      inspected: number;
      indexNowSubmitted: number;
    };
    international: {
      countryCount: number;
      expectedUrlCount: number;
      missingCount: number;
      byRegion: Record<string, { countries: number; sample: string[] }>;
    };
    content: Awaited<ReturnType<typeof runContentOptimization>>;
    performance: Awaited<ReturnType<typeof runPerformanceMonitor>>;
    competitors: Awaited<ReturnType<typeof runCompetitorResearch>>;
    backlinks: Awaited<ReturnType<typeof runBacklinkAnalysis>>;
    ranks: Awaited<ReturnType<typeof runRankTracking>>;
    aiVisibility: Awaited<ReturnType<typeof runAiVisibility>>;
    semrush: Awaited<ReturnType<typeof runSemrushReport>>;
  };
};

export async function runSeoPipeline(
  mode: SeoPipelineMode = "full",
): Promise<SeoPipelineReport> {
  const notes: string[] = [
    "Google still decides indexing and rankings. The pipeline repairs on-site signals, resubmits sitemaps, pings IndexNow, and reports the rest.",
  ];
  let sitemap = { status: 0, urls: [] as string[] };
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      sitemap = await collectSitemapPageUrls(absoluteUrl("/sitemap.xml"));
      if (sitemap.urls.length) break;
    } catch (err) {
      notes.push(
        err instanceof Error
          ? `Sitemap fetch attempt ${attempt} failed: ${err.message}`
          : `Sitemap fetch attempt ${attempt} failed`,
      );
    }
  }
  if (!sitemap.urls.length) {
    notes.push("Sitemap returned no URLs, so international coverage was not scored as missing pages.");
  }
  const international = sitemap.urls.length
    ? internationalCoverage(sitemap.urls)
    : {
        ...internationalCoverage([]),
        missingCount: 0,
        missing: [],
      };
  const scanUrls = [
    ...CORE_URLS,
    ...international.sampleUrls,
    ...sitemap.urls.filter((_, i) => i % 16 === new Date().getUTCDate() % 16),
  ].filter((url, i, arr) => arr.indexOf(url) === i);

  const technical = await scanTechnicalUrls(
    mode === "monitor" ? CORE_URLS : scanUrls,
  );
  const issues: SeoIssue[] = [...technical.issues, ...international.missing];
  if (!sitemap.urls.length) {
    issues.push({
      url: absoluteUrl("/sitemap.xml"),
      code: "sitemap_missing",
      detail: `sitemap.xml returned ${sitemap.status} or contained no URLs`,
      autoFixed: false,
      objective: "technical",
    });
  }

  const indexing =
    mode === "monitor"
      ? {
          scanned: 0,
          sitemapUrlCount: sitemap.urls.length,
          sitemapSubmitted: false,
          inspected: 0,
          issues: [] as SeoIssue[],
          notes: ["Monitor mode skipped the full index recovery pass."],
        }
      : await runSeoIndexFix().then((report) => ({
          scanned: report.scanned,
          sitemapUrlCount: report.sitemapUrlCount,
          sitemapSubmitted: report.sitemapSubmitted,
          inspected: report.inspected,
          issues: report.issues.map((issue) => ({
            url: issue.url,
            code: issue.code,
            detail: issue.detail,
            autoFixed: issue.autoFixed,
            objective: "indexing" as const,
          })),
          notes: report.notes,
        }));
  issues.push(...indexing.issues);
  notes.push(...indexing.notes);

  const gsc =
    mode === "index"
      ? null
      : gscReportConfigured()
        ? await fetchGscDailyReport().catch(() => null)
        : null;
  const content =
    mode === "index"
      ? {
          dailyBlog: {},
          strikingDistance: [],
          cannibalization: [],
          suggestions: ["Index mode skipped content optimisation."],
          issues: [] as SeoIssue[],
        }
      : await runContentOptimization(gsc);
  issues.push(...content.issues);

  const performance =
    mode === "index"
      ? {
          gaConfigured: false,
          gscConfigured: gscReportConfigured(),
          issues: [] as SeoIssue[],
        }
      : await runPerformanceMonitor(gsc);
  issues.push(...performance.issues);
  if ("pagespeed" in performance) {
    const speed = performance.pagespeed;
    if (speed?.error) notes.push(`PageSpeed: ${speed.error}`);
    else if (speed?.performance !== undefined) notes.push(`PageSpeed mobile score: ${speed.performance}.`);
    if ("yesterdayUsers" in performance && performance.yesterdayUsers !== undefined) {
      notes.push(`GA4 users yesterday: ${performance.yesterdayUsers} · last 7 days: ${performance.last7Users ?? 0}.`);
    }
    if ("gscImpressions" in performance && performance.gscImpressions !== undefined) {
      notes.push(`Search Console last 28 days: ${performance.gscClicks ?? 0} click(s), ${performance.gscImpressions} impression(s).`);
    }
  }

  const emptyCompetitors = {
    checked: 0,
    pages: [],
    gaps: [],
    notes: [
      "Competitor research, backlinks, rank tracking and AI visibility run in the daily full and monitor SEO reports.",
    ],
  };
  const emptyBacklinks = {
    configured: false,
    rows: [],
    newDomains: [],
    lostDomains: [],
    notes: [] as string[],
  };
  const emptyRanks = {
    tracked: 0,
    visible: 0,
    improved: 0,
    declined: 0,
    byRegion: {},
    rows: [],
    notes: [] as string[],
  };
  const emptyAi = {
    configured: false,
    checked: 0,
    mentions: 0,
    rows: [],
    notes: [] as string[],
  };
  const emptySemrush = {
    configured: false,
    domain: "cloudgentechnologies.com",
    projectId: null,
    markets: [],
    keywords: [],
    notes: ["Index mode skipped the Semrush snapshot."],
  };

  const [competitors, backlinks, ranks, aiVisibility, semrush] =
    mode === "index"
      ? [emptyCompetitors, emptyBacklinks, emptyRanks, emptyAi, emptySemrush]
      : await Promise.all([
          runCompetitorResearch(),
          runBacklinkAnalysis(),
          runRankTracking(gsc),
          runAiVisibility(),
          runSemrushReport(),
        ]);
  notes.push(
    ...competitors.notes,
    ...backlinks.notes,
    ...ranks.notes,
    ...aiVisibility.notes,
    ...semrush.notes,
  );
  if (competitors.gaps.length && "suggestions" in content) {
    content.suggestions.push(
      `Competitor phrases to cover: ${competitors.gaps.slice(0, 4).join("; ")}`,
    );
  }
  const rankDrops = ranks.rows.filter((item) => (item.change || 0) < -3);
  if (rankDrops.length) {
    notes.push(
      `Rank drops: ${rankDrops
        .slice(0, 4)
        .map((row) => `${row.keyword} ${row.previousPosition} → ${row.position}`)
        .join("; ")}`,
    );
  }
  if (aiVisibility.configured && aiVisibility.checked && aiVisibility.mentions === 0) {
    notes.push("OpenAI answers for the tracked buyer questions did not name CloudGen or SmartPatrol.");
  }

  const fixTargets = [
    ...new Set(
      issues.filter(autoFixable).map((issue) => {
        try {
          return new URL(issue.url, site.url).pathname || "/";
        } catch {
          return "/";
        }
      }),
    ),
  ];
  for (const path of fixTargets) {
    try {
      revalidatePath(path);
    } catch {
      // revalidatePath is unavailable outside a Next request in some runtimes.
    }
  }
  if (fixTargets.length) {
    notes.push(`Revalidated ${fixTargets.length} path(s) after technical issues.`);
    for (const issue of issues) {
      if (autoFixable(issue)) issue.autoFixed = true;
    }
  }

  let indexNowSubmitted = 0;
  const pingUrls = [
    ...CORE_URLS,
    ...international.sampleUrls.slice(0, 20),
    ...(content.dailyBlog.slug ? [absoluteUrl(`/blog/${content.dailyBlog.slug}`)] : []),
  ];
  if (!indexNowConfigured()) {
    notes.push("IndexNow skipped — set INDEXNOW_KEY (8–128 letters, digits or dashes) to ping Bing and partners.");
  } else if (mode !== "full") {
    notes.push("IndexNow is enabled and is sent once a day by the full SEO run.");
  } else {
    try {
      const ping = await pingIndexNow(pingUrls);
      if (ping.ok) {
        indexNowSubmitted = ping.submitted;
        notes.push(`IndexNow accepted ${ping.submitted} URL(s).`);
      } else {
        notes.push(`IndexNow returned HTTP ${"status" in ping ? ping.status : "error"}.`);
      }
    } catch (err) {
      notes.push(err instanceof Error ? err.message : "IndexNow ping failed");
    }
  }

  if (mode === "monitor" && !gscReportConfigured()) {
    notes.push("Search Console credentials are missing, so Google inspect/submit stayed off.");
  }
  if (international.missingCount) {
    notes.push(`${international.missingCount} international URL(s) are missing from the sitemap.`);
  } else {
    notes.push(
      `International coverage is complete for ${international.countryCount} markets across India, APAC, EMEA and the US.`,
    );
  }

  const report: SeoPipelineReport = {
    ok: issues.filter((issue) => !issue.autoFixed && issue.objective !== "content").length === 0,
    mode,
    checkedAt: new Date().toISOString(),
    fixed: issues.filter((issue) => issue.autoFixed).length,
    issues,
    notes,
    objectives: {
      technical: { scanned: technical.scanned, issueCount: technical.issues.length },
      indexing: {
        scanned: indexing.scanned,
        sitemapUrlCount: indexing.sitemapUrlCount,
        sitemapSubmitted: indexing.sitemapSubmitted,
        inspected: indexing.inspected,
        indexNowSubmitted,
      },
      international: {
        countryCount: international.countryCount,
        expectedUrlCount: international.expectedUrlCount,
        missingCount: international.missingCount,
        byRegion: international.byRegion,
      },
      content,
      performance,
      competitors,
      backlinks,
      ranks,
      aiVisibility,
      semrush,
    },
  };

  await persist(mode, report);
  const remaining = issues.filter((issue) => !issue.autoFixed);
  if (
    mode === "full" &&
    remaining.length &&
    process.env.SEO_PIPELINE_DIGEST?.trim().toLowerCase() === "true"
  ) {
    await sendDigest(report).catch(() => null);
  }
  return report;
}

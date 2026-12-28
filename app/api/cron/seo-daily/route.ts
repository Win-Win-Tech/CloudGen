import { NextResponse } from "next/server";
import { crmSnapshot, processDueFollowups } from "@/lib/crm";
import { smartPatrolPricingSubject } from "@/lib/emailSubject";
import { ensureTodaysDailyBlog } from "@/lib/dailyBlog";
import { fetchGaDailyReport, gaReportConfigured } from "@/lib/gaReport";
import { fetchGscDailyReport, gscReportConfigured } from "@/lib/gscReport";
import { dailyDigestRecipients, dailyEmailCc, mailConfigured, sendSimpleEmail } from "@/lib/mail";
import { runOutreachDailyAgent } from "@/lib/outreachAgent";
import { crmFollowupDailyLimit } from "@/lib/smtpBudget";
import { runSeoHealthCheck } from "@/lib/seoDaily";
import { runSeoIndexFix } from "@/lib/seoIndexFix";
import { sendSeoDailyDigest } from "@/lib/seoDigestMail";
import { processDueWhatsAppDemoReminders } from "@/lib/whatsappDemoReminders";
import { site } from "@/lib/site";
import {
  ensureGlobalVisitorAccess,
  tawkAdminConfigured,
} from "@/lib/tawkAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Daily SEO + GA4 + Search Console + CRM follow-ups + B2B outreach agent (Vercel Cron).
 * - URL health check
 * - Google Search Console keyword / click tables
 * - GA4 Data API traffic snapshot
 * - CRM nurture emails due today (day 2 / 5 / 10; day 0 also fires on form submit)
 * - Outreach agent: rotate buyer segments, digest to sales, optional prospect sends
 * - Email digests
 *
 * Schedule: vercel.json → 30 2 * * * (8:00 AM IST)
 * CRM + outreach stay on this job so we do not exceed Hobby cron limits / intervals.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const outreach = await runOutreachDailyAgent().catch((err: unknown) => ({
    error: err instanceof Error ? err.message : "outreach agent failed",
  }));
  const whatsappReminders = await processDueWhatsAppDemoReminders(40).catch((err: unknown) => ({
    processed: 0,
    sent: 0,
    held: 0,
    failed: 0,
    error: err instanceof Error ? err.message : "WhatsApp demo reminders failed",
  }));

  const [report, ga, gsc, crmRun, tawkGlobal, dailyBlog, indexFix] = await Promise.all([
    runSeoHealthCheck(),
    gaReportConfigured()
      ? fetchGaDailyReport()
      : Promise.resolve(null),
    gscReportConfigured()
      ? fetchGscDailyReport()
      : Promise.resolve(null),
    processDueFollowups(crmFollowupDailyLimit()).catch((err: unknown) => ({
      processed: 0,
      sent: 0,
      failed: 0,
      completed: 0,
      skipped: 0,
      details: [],
      error: err instanceof Error ? err.message : "CRM follow-up failed",
    })),
    tawkAdminConfigured()
      ? ensureGlobalVisitorAccess().catch((err: unknown) => ({
          ok: false as const,
          propertyId: site.tawkPropertyId,
          widgetId: site.tawkWidgetId,
          error: err instanceof Error ? err.message : "tawk global access failed",
        }))
      : Promise.resolve({
          ok: true as const,
          skipped: true as const,
          reason: "TAWK_API_KEY not set",
          propertyId: site.tawkPropertyId,
          widgetId: site.tawkWidgetId,
        }),
    ensureTodaysDailyBlog(new Date(), { source: "seo-daily" }).catch((err: unknown) => ({
      error: err instanceof Error ? err.message : "daily blog upsert failed",
    })),
    runSeoIndexFix().catch((err: unknown) => ({
      checkedAt: new Date().toISOString(),
      scanned: 0,
      sitemapUrlCount: 0,
      issues: [],
      fixed: 0,
      sitemapSubmitted: false,
      sitemapSubmitError: err instanceof Error ? err.message : "index fix failed",
      inspected: 0,
      gscConfigured: false,
      notes: [err instanceof Error ? err.message : "index fix failed"],
    })),
  ]);

  let mail: { sent: boolean; provider: string } = {
    sent: false,
    provider: "none",
  };

  if (mailConfigured()) {
    mail = await sendSeoDailyDigest(report, ga, gsc, indexFix);
  }

  let crmSummaryMail: { sent: boolean; provider: string } = {
    sent: false,
    provider: "none",
  };
  const crmOk = !("error" in crmRun && crmRun.error);
  if (
    mailConfigured() &&
    crmOk &&
    (crmRun.sent > 0 || crmRun.failed > 0 || crmRun.completed > 0)
  ) {
    const snapshot = await crmSnapshot().catch(() => null);
    const lines = [
      `CloudGen CRM follow-up run (with SEO daily)`,
      "",
      `Processed: ${crmRun.processed}`,
      `Sent: ${crmRun.sent}`,
      `Failed: ${crmRun.failed}`,
      `Completed sequences: ${crmRun.completed}`,
      `Skipped: ${crmRun.skipped}`,
      "",
      "Details:",
      ...crmRun.details
        .slice(0, 30)
        .map(
          (d) =>
            `- ${d.email} · ${d.step} · ${d.status}${d.error ? ` (${d.error})` : ""}`,
        ),
      "",
      ...(snapshot
        ? [
            "CRM snapshot:",
            ...snapshot.stages.map((s) => `- ${s.stage}: ${s.count}`),
            `- Open sales tasks: ${snapshot.openTasks}`,
            `- Active sequences: ${snapshot.activeSequences}`,
            "",
          ]
        : []),
      site.url,
    ];
    crmSummaryMail = await sendSimpleEmail({
      to: dailyDigestRecipients(process.env.CRM_DIGEST_TO),
      cc: dailyEmailCc(),
      subject: smartPatrolPricingSubject("CRM follow-ups"),
      text: lines.join("\n"),
      html: `<pre style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.45">${lines
        .map((l) =>
          l
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;"),
        )
        .join("\n")}</pre>`,
    });
  }

  return NextResponse.json({
    ok:
      report.failing.length === 0 &&
      !(ga?.error && !ga.yesterday) &&
      !(gsc?.error && !gsc.totals) &&
      crmOk &&
      crmRun.failed === 0,
    checkedAt: report.checkedAt,
    total: report.total,
    okCount: report.okCount,
    failing: report.failing.map((f) => ({
      path: f.path,
      status: f.status,
      error: f.error,
    })),
    focus: {
      cluster: report.focus.cluster,
      primaryUrl: report.focus.primaryUrl,
      keywords: report.focus.keywords.slice(0, 8),
    },
    searchConsole: gsc
      ? {
          configured: gsc.configured,
          siteUrl: gsc.siteUrl,
          startDate: gsc.startDate,
          endDate: gsc.endDate,
          error: gsc.error,
          totals: gsc.totals,
          queryCount: gsc.topQueries.length,
          pageCount: gsc.topPages.length,
          focusQueryPageCount: gsc.focusQueryPages.length,
          queriesTruncated: gsc.queriesTruncated || false,
          pagesTruncated: gsc.pagesTruncated || false,
          queryPagesTruncated: gsc.queryPagesTruncated || false,
          // Full keyword list is in the email; keep the JSON payload short.
          topQueries: gsc.topQueries.slice(0, 25),
          topPages: gsc.topPages.slice(0, 15),
          focusQueryPages: gsc.focusQueryPages.slice(0, 25),
        }
      : { configured: false },
    analytics: ga
      ? {
          configured: ga.configured,
          propertyId: ga.propertyId,
          error: ga.error,
          yesterday: ga.yesterday,
          last7Days: ga.last7Days,
          topPages: ga.topPages.slice(0, 5),
          topChannels: ga.topChannels.slice(0, 5),
        }
      : { configured: false },
    crm: crmRun,
    crmSummaryMail,
    mail,
    tawkGlobal,
    dailyBlog:
      dailyBlog && "slug" in dailyBlog
        ? { slug: dailyBlog.slug, title: dailyBlog.title }
        : dailyBlog,
    indexFix: {
      scanned: indexFix.scanned,
      sitemapUrlCount: indexFix.sitemapUrlCount,
      issueCount: indexFix.issues.length,
      fixed: indexFix.fixed,
      sitemapSubmitted: indexFix.sitemapSubmitted,
      sitemapSubmitError: indexFix.sitemapSubmitError,
      inspected: indexFix.inspected,
      notes: indexFix.notes,
      issues: indexFix.issues.slice(0, 20),
    },
    outreach,
    whatsappReminders,
  });
}

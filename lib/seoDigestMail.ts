import { smartPatrolPricingSubject } from "@/lib/emailSubject";
import type { GaDailyReport } from "@/lib/gaReport";
import { formatDuration, formatPct } from "@/lib/gaReport";
import { gaRegionLine, groupGaCountries } from "@/lib/gaRegions";
import type {
  GscDailyReport,
  GscQueryPageRow,
  GscQueryRow,
} from "@/lib/gscReport";
import {
  formatCtr,
  formatPosition,
  shortGscPagePath,
  sumGscRows,
} from "@/lib/gscReport";
import { SEO_DIGEST_FOCUS_SEEDS } from "@/lib/seoKeywords";
import type { SeoDailyReport } from "@/lib/seoDaily";
import type { IndexFixReport } from "@/lib/seoIndexFix";
import { dailyDigestRecipients, dailyEmailCc, sendSimpleEmail } from "@/lib/mail";
import { site } from "@/lib/site";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function listLines(
  rows: { label: string; value: number }[],
  empty = "None yet.",
) {
  if (!rows.length) return [empty];
  return rows.map((r) => `- ${r.label}: ${r.value}`);
}

function listHtml(
  rows: { label: string; value: number }[],
  empty = "None yet.",
) {
  if (!rows.length) return `<p style="color:#5c6b7a">${escapeHtml(empty)}</p>`;
  return `<ul>${rows
    .map(
      (r) =>
        `<li><code>${escapeHtml(r.label)}</code> — <strong>${r.value}</strong></li>`,
    )
    .join("")}</ul>`;
}

function gaTextBlock(ga: GaDailyReport | null | undefined) {
  if (!ga) {
    return ["Google Analytics:", "- Not included in this run."];
  }
  if (!ga.configured) {
    return [
      "Google Analytics:",
      `- Not configured (${ga.error || "set GA4_PROPERTY_ID + GA_SERVICE_ACCOUNT_JSON"})`,
    ];
  }
  if (ga.error && !ga.yesterday) {
    return ["Google Analytics:", `- API error: ${ga.error}`];
  }

  const y = ga.yesterday!;
  const w = ga.last7Days!;
  return [
    "Google Analytics (GA4)",
    `Property: ${ga.propertyId}`,
    "",
    "Yesterday:",
    `- Users: ${y.activeUsers}`,
    `- Sessions: ${y.sessions}`,
    `- Page views: ${y.screenPageViews}`,
    `- Engaged sessions: ${y.engagedSessions}`,
    `- Avg session: ${formatDuration(y.averageSessionDurationSec)}`,
    `- Bounce rate: ${formatPct(y.bounceRate)}`,
    "",
    "Last 7 days:",
    `- Users: ${w.activeUsers}`,
    `- Sessions: ${w.sessions}`,
    `- Page views: ${w.screenPageViews}`,
    `- Engaged sessions: ${w.engagedSessions}`,
    "",
    "Top pages (7d, views):",
    ...listLines(ga.topPages),
    "",
    "Top channels (7d, sessions):",
    ...listLines(ga.topChannels),
    "",
    "Countries by region (7d, users):",
    ...(ga.topCountries.length
      ? groupGaCountries(ga.topCountries).map((group) => `- ${gaRegionLine(group)}`)
      : ["None yet."]),
    "",
    "Top sources / medium (7d):",
    ...listLines(ga.topSources),
    "",
    "Organic search landing pages (7d):",
    ...listLines(ga.organicLandingPages, "No organic landings yet."),
  ];
}

function gscTableText(rows: GscQueryRow[], empty: string) {
  if (!rows.length) return [empty];
  return [
    "Keyword / page | Clicks | Impressions | CTR | Avg position",
    ...rows.map(
      (r) =>
        `${r.query} | ${r.clicks} | ${r.impressions} | ${formatCtr(r.ctr)} | ${formatPosition(r.position)}`,
    ),
  ];
}

function gscFocusQueryPageText(
  rows: GscQueryPageRow[],
  siteUrl: string | null | undefined,
  empty: string,
) {
  if (!rows.length) return [empty];
  return [
    "Keyword | Page | Position | Clicks | Impressions | CTR",
    ...rows.map((r) => {
      const page = shortGscPagePath(r.page, siteUrl);
      return `${r.query} | ${page} | ${formatPosition(r.position)} | ${r.clicks} | ${r.impressions} | ${formatCtr(r.ctr)}`;
    }),
  ];
}

function gscTableHtml(rows: GscQueryRow[], empty: string, firstCol: string) {
  if (!rows.length) {
    return `<p style="color:#5c6b7a">${escapeHtml(empty)}</p>`;
  }
  const head = `
    <tr>
      <th align="left" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">${escapeHtml(firstCol)}</th>
      <th align="right" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">Clicks</th>
      <th align="right" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">Impressions</th>
      <th align="right" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">CTR</th>
      <th align="right" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">Avg pos</th>
    </tr>`;
  const body = rows
    .map(
      (r) => `
    <tr>
      <td style="padding:6px 8px;border-bottom:1px solid #eef2f6;max-width:280px;word-break:break-word">${escapeHtml(r.query)}</td>
      <td align="right" style="padding:6px 8px;border-bottom:1px solid #eef2f6"><strong>${r.clicks}</strong></td>
      <td align="right" style="padding:6px 8px;border-bottom:1px solid #eef2f6">${r.impressions}</td>
      <td align="right" style="padding:6px 8px;border-bottom:1px solid #eef2f6">${escapeHtml(formatCtr(r.ctr))}</td>
      <td align="right" style="padding:6px 8px;border-bottom:1px solid #eef2f6">${escapeHtml(formatPosition(r.position))}</td>
    </tr>`,
    )
    .join("");
  return `<table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0 16px">${head}${body}</table>`;
}

function gscFocusQueryPageHtml(
  rows: GscQueryPageRow[],
  siteUrl: string | null | undefined,
  empty: string,
) {
  if (!rows.length) {
    return `<p style="color:#5c6b7a">${escapeHtml(empty)}</p>`;
  }
  const head = `
    <tr>
      <th align="left" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">Keyword</th>
      <th align="left" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">Page</th>
      <th align="right" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">Position</th>
      <th align="right" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">Clicks</th>
      <th align="right" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">Impressions</th>
      <th align="right" style="padding:6px 8px;border-bottom:1px solid #d9e2ec">CTR</th>
    </tr>`;
  const body = rows
    .map((r) => {
      const page = shortGscPagePath(r.page, siteUrl);
      return `
    <tr>
      <td style="padding:6px 8px;border-bottom:1px solid #eef2f6;max-width:220px;word-break:break-word">${escapeHtml(r.query)}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eef2f6;max-width:200px;word-break:break-word"><code style="font-size:12px">${escapeHtml(page)}</code></td>
      <td align="right" style="padding:6px 8px;border-bottom:1px solid #eef2f6"><strong>${escapeHtml(formatPosition(r.position))}</strong></td>
      <td align="right" style="padding:6px 8px;border-bottom:1px solid #eef2f6">${r.clicks}</td>
      <td align="right" style="padding:6px 8px;border-bottom:1px solid #eef2f6">${r.impressions}</td>
      <td align="right" style="padding:6px 8px;border-bottom:1px solid #eef2f6">${escapeHtml(formatCtr(r.ctr))}</td>
    </tr>`;
    })
    .join("");
  return `<table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0 16px">${head}${body}</table>`;
}

function gscAnonymizedNote(gsc: GscDailyReport) {
  const t = gsc.totals;
  if (!t) return [];
  const named = sumGscRows(gsc.topQueries);
  const missingClicks = Math.max(0, t.clicks - named.clicks);
  const missingImpressions = Math.max(0, t.impressions - named.impressions);
  if (missingClicks === 0 && missingImpressions === 0) return [];
  return [
    `Note: ${missingClicks} click(s) and ${missingImpressions} impression(s) are in period totals but not attached to a named keyword (Google anonymizes some low-volume queries).`,
  ];
}

function gscTextBlock(gsc: GscDailyReport | null | undefined) {
  if (!gsc) {
    return ["Google Search keywords:", "- Not included in this run."];
  }
  if (!gsc.configured) {
    return [
      "Google Search keywords:",
      `- Not configured (${gsc.error || "set GA_SERVICE_ACCOUNT_JSON + add the service account to Search Console"})`,
    ];
  }
  if (gsc.error && !gsc.totals) {
    return ["Google Search keywords:", `- API error: ${gsc.error}`];
  }

  const t = gsc.totals!;
  const queryCount = gsc.topQueries.length;
  const pageCount = gsc.topPages.length;
  const focusRows = gsc.focusQueryPages || [];
  const focusCount = focusRows.length;
  const anonNote = gscAnonymizedNote(gsc);
  const truncNote = gsc.queriesTruncated
    ? ` (list capped; more keywords exist in Search Console)`
    : "";
  const pageTruncNote = gsc.pagesTruncated
    ? ` (list capped; more pages exist in Search Console)`
    : "";

  return [
    "Google Search keywords (Search Console)",
    `Property: ${gsc.siteUrl}`,
    `Period: ${gsc.startDate} → ${gsc.endDate} (last 28 final days; GSC lags ~2–3 days)`,
    "",
    "People from Google Search (period totals):",
    `- Clicks (visited from Google): ${t.clicks}`,
    `- Impressions (showed in Google results): ${t.impressions}`,
    `- CTR: ${formatCtr(t.ctr)}`,
    `- Avg position: ${formatPosition(t.position)}`,
    "",
    `Focus / related product keywords with page + position (${focusCount}):`,
    "Includes the Tamil Nadu / ANPR / QR / biometric seed themes and closely related customer searches.",
    "Tracked seed themes:",
    ...SEO_DIGEST_FOCUS_SEEDS.map((s) => `- ${s}`),
    "",
    "Each row: keyword | page | position | clicks | impressions | CTR",
    ...gscFocusQueryPageText(
      focusRows,
      gsc.siteUrl,
      "No matching / related keyword×page rows yet for this period.",
    ),
    "",
    `All keywords customers typed in Google (${queryCount})${truncNote}:`,
    "Each row: search text | clicks | impressions | CTR | avg position",
    ...gscTableText(gsc.topQueries, "No keyword data yet for this period."),
    ...(anonNote.length ? ["", ...anonNote] : []),
    "",
    `All landing pages from Google (${pageCount})${pageTruncNote}:`,
    ...gscTableText(gsc.topPages, "No page data yet for this period."),
  ];
}

function gscHtmlBlock(gsc: GscDailyReport | null | undefined) {
  if (!gsc) {
    return `<p style="color:#5c6b7a">Not included in this run.</p>`;
  }
  if (!gsc.configured) {
    return `<p style="color:#b45309">Not configured — set <code>GA_SERVICE_ACCOUNT_JSON</code>, enable Search Console API in GCP, and add the service account email as a user on the Search Console property${gsc.error ? ` (${escapeHtml(gsc.error)})` : ""}.</p>`;
  }
  if (gsc.error && !gsc.totals) {
    return `<p style="color:#b91c1c">API error: ${escapeHtml(gsc.error)}</p>`;
  }

  const t = gsc.totals!;
  const queryCount = gsc.topQueries.length;
  const pageCount = gsc.topPages.length;
  const focusRows = gsc.focusQueryPages || [];
  const focusCount = focusRows.length;
  const anon = gscAnonymizedNote(gsc);
  const truncHtml = gsc.queriesTruncated
    ? `<p style="color:#b45309;font-size:13px">List capped — more keywords exist in Search Console.</p>`
    : "";
  const pageTruncHtml = gsc.pagesTruncated
    ? `<p style="color:#b45309;font-size:13px">List capped — more pages exist in Search Console.</p>`
    : "";
  const seedListHtml = `<ul style="margin:0 0 8px;padding-left:18px;color:#5c6b7a;font-size:13px">${SEO_DIGEST_FOCUS_SEEDS.map(
    (s) => `<li>${escapeHtml(s)}</li>`,
  ).join("")}</ul>`;

  return `
    <p style="color:#5c6b7a;margin:0 0 8px">Property <code>${escapeHtml(String(gsc.siteUrl))}</code><br/>
    Period <strong>${escapeHtml(String(gsc.startDate))}</strong> → <strong>${escapeHtml(String(gsc.endDate))}</strong> (last 28 final days; Search Console lags ~2–3 days)</p>
    <h4 style="margin:12px 0 6px">People from Google Search</h4>
    <ul>
      <li>Clicks (visited from Google): <strong>${t.clicks}</strong></li>
      <li>Impressions (appeared in Google): <strong>${t.impressions}</strong></li>
      <li>CTR: <strong>${escapeHtml(formatCtr(t.ctr))}</strong></li>
      <li>Avg position: <strong>${escapeHtml(formatPosition(t.position))}</strong></li>
    </ul>
    <h4 style="margin:12px 0 6px">Focus / related keywords · page · position (${focusCount})</h4>
    <p style="color:#5c6b7a;margin:0 0 8px;font-size:13px">Customer Google searches that match these product themes or are closely related — with landing page path and average position.</p>
    ${seedListHtml}
    ${gscFocusQueryPageHtml(
      focusRows,
      gsc.siteUrl,
      "No matching / related keyword×page rows yet for this period.",
    )}
    <h4 style="margin:12px 0 6px">All keywords customers searched on Google (${queryCount})</h4>
    <p style="color:#5c6b7a;margin:0 0 8px;font-size:13px">Every named Search Console query for this period, with clicks, impressions, CTR and average position (sorted by clicks, then impressions).</p>
    ${truncHtml}
    ${gscTableHtml(gsc.topQueries, "No keyword data yet for this period.", "Search text / keyword")}
    ${
      anon.length
        ? `<p style="color:#5c6b7a;font-size:13px">${escapeHtml(anon[0]!)}</p>`
        : ""
    }
    <h4 style="margin:12px 0 6px">All landing pages from Google (${pageCount})</h4>
    ${pageTruncHtml}
    ${gscTableHtml(gsc.topPages, "No page data yet for this period.", "Page")}
  `;
}
function gaHtmlBlock(ga: GaDailyReport | null | undefined) {
  if (!ga) {
    return `<p style="color:#5c6b7a">Not included in this run.</p>`;
  }
  if (!ga.configured) {
    return `<p style="color:#b45309">Not configured — set <code>GA4_PROPERTY_ID</code> and <code>GA_SERVICE_ACCOUNT_JSON</code>.</p>`;
  }
  if (ga.error && !ga.yesterday) {
    return `<p style="color:#b91c1c">API error: ${escapeHtml(ga.error)}</p>`;
  }

  const y = ga.yesterday!;
  const w = ga.last7Days!;
  return `
    <p style="color:#5c6b7a;margin:0 0 8px">Property <code>${escapeHtml(String(ga.propertyId))}</code></p>
    <h4 style="margin:12px 0 6px">Yesterday</h4>
    <ul>
      <li>Users: <strong>${y.activeUsers}</strong></li>
      <li>Sessions: <strong>${y.sessions}</strong></li>
      <li>Page views: <strong>${y.screenPageViews}</strong></li>
      <li>Engaged sessions: <strong>${y.engagedSessions}</strong></li>
      <li>Avg session: <strong>${escapeHtml(formatDuration(y.averageSessionDurationSec))}</strong></li>
      <li>Bounce rate: <strong>${escapeHtml(formatPct(y.bounceRate))}</strong></li>
    </ul>
    <h4 style="margin:12px 0 6px">Last 7 days</h4>
    <ul>
      <li>Users: <strong>${w.activeUsers}</strong></li>
      <li>Sessions: <strong>${w.sessions}</strong></li>
      <li>Page views: <strong>${w.screenPageViews}</strong></li>
      <li>Engaged sessions: <strong>${w.engagedSessions}</strong></li>
    </ul>
    <h4 style="margin:12px 0 6px">Top pages (7d)</h4>
    ${listHtml(ga.topPages)}
    <h4 style="margin:12px 0 6px">Top channels (7d)</h4>
    ${listHtml(ga.topChannels)}
    <h4 style="margin:12px 0 6px">Countries by region (7d, users)</h4>
    ${
      ga.topCountries.length
        ? `<ul>${groupGaCountries(ga.topCountries)
            .map(
              (group) =>
                `<li><strong>${escapeHtml(group.region)} — ${group.total}</strong>: ${escapeHtml(
                  group.countries.map((row) => `${row.label} ${row.value}`).join(", "),
                )}</li>`,
            )
            .join("")}</ul>`
        : `<p style="color:#5c6b7a">None yet.</p>`
    }
    <h4 style="margin:12px 0 6px">Top sources / medium (7d)</h4>
    ${listHtml(ga.topSources)}
    <h4 style="margin:12px 0 6px">Organic landing pages (7d)</h4>
    ${listHtml(ga.organicLandingPages, "No organic landings yet.")}
  `;
}

export function formatSeoDigest(
  report: SeoDailyReport,
  ga?: GaDailyReport | null,
  gsc?: GscDailyReport | null,
  indexFix?: IndexFixReport | null,
) {
  const date = report.checkedAt.slice(0, 10);
  const statusLabel =
    report.failing.length === 0
      ? "All clear"
      : `${report.failing.length} URL issue(s)`;

  const gscClicks = gsc?.totals?.clicks;
  const trafficHint =
    typeof gscClicks === "number" && gscClicks > 0
      ? ` · ${gscClicks} Google clicks`
      : ga?.yesterday && ga.yesterday.sessions > 0
        ? ` · ${ga.yesterday.sessions} sess yesterday`
        : "";

  const subject = smartPatrolPricingSubject(`SEO daily ${date}`);

  const failLines =
    report.failing.length === 0
      ? ["None — all monitored URLs OK."]
      : report.failing.map(
          (f) =>
            `- ${f.path} → ${f.status ?? "ERR"}${f.error ? ` (${f.error})` : ""} ${f.url}`,
        );

  const kw = report.focus.keywords.slice(0, 8).map((k) => `- ${k}`);

  const text = [
    `CloudGen / SmartPatrol — daily SEO + Analytics digest (${date})`,
    "",
    `Health: ${report.okCount}/${report.total} OK`,
    `Focus cluster today: ${report.focus.cluster}`,
    `Primary page: ${report.focus.primaryUrl}`,
    "",
    "Failing URLs:",
    ...failLines,
    "",
    "Google index auto-fix:",
    ...(indexFix
      ? [
          `- Scanned ${indexFix.scanned} URLs (${indexFix.sitemapUrlCount} in sitemap)`,
          `- Issues: ${indexFix.issues.length} · repaired on recheck: ${indexFix.fixed}`,
          `- Sitemap submitted to Search Console: ${indexFix.sitemapSubmitted ? "yes" : "no"}`,
          ...(indexFix.sitemapSubmitError
            ? [`- Sitemap submit error: ${indexFix.sitemapSubmitError}`]
            : []),
          ...indexFix.issues.slice(0, 12).map(
            (issue) =>
              `- ${issue.code}: ${issue.url} — ${issue.detail}${issue.autoFixed ? " (repaired)" : ""}`,
          ),
        ]
      : ["- Index scan did not run"]),
    "",
    ...gscTextBlock(gsc),
    "",
    ...gaTextBlock(ga),
    "",
    "Internal SEO targets for today (not customer searches — optimize titles/H1/FAQ):",
    ...kw,
    "",
    "Search Console links:",
    `- Performance: ${report.gscLinks.performance}`,
    `- Indexing: ${report.gscLinks.indexing}`,
    `- Removals: ${report.gscLinks.removals}`,
    "",
    `Site: ${site.url}`,
  ].join("\n");

  const failHtml =
    report.failing.length === 0
      ? `<p style="color:#0f7b3a">None — all monitored URLs OK.</p>`
      : `<ul>${report.failing
          .map(
            (f) =>
              `<li><code>${escapeHtml(f.path)}</code> → <strong>${f.status ?? "ERR"}</strong> ${escapeHtml(f.url)}${f.error ? ` <em>(${escapeHtml(f.error)})</em>` : ""}</li>`,
          )
          .join("")}</ul>`;

  const kwHtml = `<ul>${report.focus.keywords
    .slice(0, 8)
    .map((k) => `<li>${escapeHtml(k)}</li>`)
    .join("")}</ul>`;

  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;line-height:1.5;color:#1a1f2c;max-width:720px">
      <h2 style="margin:0 0 8px">Daily SEO + Analytics digest</h2>
      <p style="margin:0 0 16px;color:#5c6b7a">${escapeHtml(date)} · ${escapeHtml(site.product)}</p>
      <p><strong>Health:</strong> ${report.okCount}/${report.total} OK</p>
      <p><strong>Focus cluster:</strong> ${escapeHtml(report.focus.cluster)}<br/>
         <strong>Primary page:</strong> <code>${escapeHtml(report.focus.primaryUrl)}</code></p>
      <h3 style="margin:20px 0 8px">Failing URLs</h3>
      ${failHtml}
      <h3 style="margin:20px 0 8px">Google index auto-fix</h3>
      ${
        indexFix
          ? `<p>Scanned ${indexFix.scanned} URLs · ${indexFix.issues.length} issue(s) · ${indexFix.fixed} repaired on recheck · sitemap submitted: ${indexFix.sitemapSubmitted ? "yes" : "no"}</p>
      ${
        indexFix.issues.length
          ? `<ul>${indexFix.issues
              .slice(0, 12)
              .map(
                (issue) =>
                  `<li><code>${escapeHtml(issue.code)}</code> ${escapeHtml(issue.url)} — ${escapeHtml(issue.detail)}</li>`,
              )
              .join("")}</ul>`
          : `<p style="color:#0f7b3a">No index blockers found on scanned URLs.</p>`
      }`
          : `<p>Index scan did not run.</p>`
      }
      <h3 style="margin:20px 0 8px">Google Search keywords</h3>
      ${gscHtmlBlock(gsc)}
      <h3 style="margin:20px 0 8px">Google Analytics</h3>
      ${gaHtmlBlock(ga)}
      <h3 style="margin:20px 0 8px">Internal SEO targets today</h3>
      <p style="color:#5c6b7a;font-size:13px;margin:0 0 8px">Rotating focus cluster for content work — not the live customer search list above.</p>
      ${kwHtml}
      <h3 style="margin:20px 0 8px">Search Console links</h3>
      <ul>
        <li><a href="${report.gscLinks.performance}">Performance</a></li>
        <li><a href="${report.gscLinks.indexing}">Indexing</a></li>
        <li><a href="${report.gscLinks.removals}">Removals</a></li>
      </ul>
      <p style="margin-top:20px;color:#5c6b7a;font-size:13px">${escapeHtml(site.url)}</p>
    </div>
  `;

  return { subject, text, html };
}

export async function sendSeoDailyDigest(
  report: SeoDailyReport,
  ga?: GaDailyReport | null,
  gsc?: GscDailyReport | null,
  indexFix?: IndexFixReport | null,
) {
  const { subject, text, html } = formatSeoDigest(report, ga, gsc, indexFix);
  // Prefer explicit SEO_DIGEST_TO; otherwise sales@ only (never auto-CC founder).
  const to = dailyDigestRecipients(process.env.SEO_DIGEST_TO);
  return sendSimpleEmail({
    to,
    cc: dailyEmailCc(),
    subject,
    text,
    html,
    priority: "bulk",
    kind: "seo-digest",
  });
}

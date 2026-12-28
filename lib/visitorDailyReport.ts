/**
 * Daily visitor report for sales@.
 * Pulled from Google Analytics, including visitors who never opened chat.
 * Scheduled for 2:30 PM IST.
 */

import type { GaRow, GaVisitorReport } from "@/lib/gaReport";
import { formatDuration, formatPct } from "@/lib/gaReport";
import { gaRegionLine, groupGaCountries } from "@/lib/gaRegions";
import { dailyDigestRecipients, dailyEmailCc, sendSimpleEmail } from "@/lib/mail";
import { site } from "@/lib/site";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function istNowLabel() {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date());
}

function istDateLabel() {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());
}

function deltaLabel(today: number, yesterday: number) {
  if (!yesterday) return today ? "New vs yesterday" : "Same as yesterday";
  const pct = ((today - yesterday) / yesterday) * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(0)}% vs yesterday`;
}

function barChart(rows: GaRow[], empty: string) {
  if (!rows.length) {
    return `<p style="margin:0;color:#5c6b7a;font-size:14px">${escapeHtml(empty)}</p>`;
  }
  const max = Math.max(...rows.map((row) => row.value), 1);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows
    .map((row) => {
      const width = Math.max(4, Math.round((row.value / max) * 100));
      return `<tr>
        <td style="padding:7px 10px 7px 0;width:38%;font-size:13px;color:#1a1f2c;vertical-align:middle">${escapeHtml(row.label)}</td>
        <td style="padding:7px 0;vertical-align:middle">
          <div style="background:#e6eef5;border-radius:999px;height:10px;overflow:hidden">
            <div style="background:#0f6b4c;width:${width}%;height:10px;border-radius:999px"></div>
          </div>
        </td>
        <td style="padding:7px 0 7px 10px;width:48px;text-align:right;font-size:13px;font-weight:700;color:#0b3a2e">${row.value}</td>
      </tr>`;
    })
    .join("")}</table>`;
}

function dayChart(report: GaVisitorReport) {
  if (!report.daily.length) {
    return `<p style="margin:0;color:#5c6b7a;font-size:14px">No daily visitor trend yet.</p>`;
  }
  const max = Math.max(...report.daily.map((row) => row.activeUsers), 1);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${report.daily
    .map((row) => {
      const width = Math.max(4, Math.round((row.activeUsers / max) * 100));
      const [year, month, day] = row.date.split("-").map(Number);
      const label = new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(year, (month || 1) - 1, day || 1)));
      return `<tr>
        <td style="padding:7px 10px 7px 0;width:72px;font-size:13px;color:#1a1f2c">${escapeHtml(label)}</td>
        <td style="padding:7px 0">
          <div style="background:#e6eef5;border-radius:999px;height:10px;overflow:hidden">
            <div style="background:#1d4e89;width:${width}%;height:10px;border-radius:999px"></div>
          </div>
        </td>
        <td style="padding:7px 0 7px 10px;width:88px;text-align:right;font-size:12px;color:#334155">${row.activeUsers} users · ${row.pageViews} views</td>
      </tr>`;
    })
    .join("")}</table>`;
}

function kpiCell(label: string, value: string, note: string) {
  return `<td style="width:25%;padding:8px;vertical-align:top">
    <div style="background:#f4f7f6;border:1px solid #d7e3dc;border-radius:10px;padding:12px">
      <div style="font-size:11px;letter-spacing:0.04em;text-transform:uppercase;color:#5c6b7a">${escapeHtml(label)}</div>
      <div style="font-size:26px;line-height:1.2;font-weight:700;color:#0b3a2e;margin-top:4px">${escapeHtml(value)}</div>
      <div style="font-size:12px;color:#5c6b7a;margin-top:4px">${escapeHtml(note)}</div>
    </div>
  </td>`;
}

function listText(rows: GaRow[], empty: string) {
  if (!rows.length) return [empty];
  return rows.map((row) => `- ${row.label}: ${row.value}`);
}

function regionText(rows: GaRow[], empty: string) {
  if (!rows.length) return [empty];
  return groupGaCountries(rows).map((group) => `- ${gaRegionLine(group)}`);
}

function regionChart(rows: GaRow[], empty: string) {
  if (!rows.length) return barChart(rows, empty);
  return groupGaCountries(rows)
    .map(
      (group) =>
        `<div style="margin:10px 0 2px;font-size:13px;font-weight:700;color:#0b3a2e">${escapeHtml(group.region)} · ${group.total}</div>${barChart(group.countries, empty)}`,
    )
    .join("");
}

export function formatVisitorDailyReport(report: GaVisitorReport) {
  const date = istDateLabel();
  const generated = istNowLabel();
  const subject = `CloudGen visitor report — ${date}`;

  if (!report.configured || !report.today || !report.yesterday) {
    const reason = report.error || "Google Analytics is not connected.";
    const text = [
      "CloudGen daily visitor report",
      date,
      "",
      `The visitor report could not be built: ${reason}`,
      "",
      site.url,
    ].join("\n");
    const html = `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:680px;color:#1a1f2c">
      <h2 style="margin:0 0 8px">CloudGen daily visitor report</h2>
      <p style="color:#5c6b7a">${escapeHtml(date)}</p>
      <p>The visitor report could not be built: ${escapeHtml(reason)}</p>
    </div>`;
    return { subject, text, html };
  }

  const today = report.today;
  const yesterday = report.yesterday;
  const topCountry = report.countries[0];

  const text = [
    "CloudGen daily visitor report",
    `${date} · prepared ${generated}`,
    "Source: Google Analytics. This includes visitors who did not start a chat.",
    "",
    "Today so far",
    `- Users: ${today.activeUsers} (${deltaLabel(today.activeUsers, yesterday.activeUsers)})`,
    `- Sessions: ${today.sessions}`,
    `- Page views: ${today.screenPageViews}`,
    `- Engaged sessions: ${today.engagedSessions}`,
    `- Average session: ${formatDuration(today.averageSessionDurationSec)}`,
    `- Bounce rate: ${formatPct(today.bounceRate)}`,
    "",
    "Yesterday",
    `- Users: ${yesterday.activeUsers}`,
    `- Sessions: ${yesterday.sessions}`,
    `- Page views: ${yesterday.screenPageViews}`,
    "",
    "Last 30 minutes (page views)",
    ...regionText(report.realtime, "No page views in the last 30 minutes."),
    "",
    "Countries today",
    ...regionText(report.countries, "No country rows yet for today."),
    "",
    "Cities today",
    ...listText(report.cities, "No city rows yet for today."),
    "",
    "Pages today",
    ...listText(report.pages, "No page rows yet for today."),
    "",
    "Channels today",
    ...listText(report.channels, "No channel rows yet for today."),
    "",
    "Devices today",
    ...listText(report.devices, "No device rows yet for today."),
    "",
    "Last 7 days",
    ...report.daily.map(
      (row) =>
        `- ${row.date}: ${row.activeUsers} users, ${row.sessions} sessions, ${row.pageViews} page views`,
    ),
    "",
    site.url,
  ].join("\n");

  const html = `
    <div style="margin:0;padding:0;background:#f3f5f7">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f7;padding:24px 0">
        <tr>
          <td align="center">
            <table role="presentation" width="680" cellpadding="0" cellspacing="0" style="width:680px;max-width:680px;background:#ffffff;border-radius:14px;overflow:hidden;font-family:Segoe UI,Arial,sans-serif;color:#1a1f2c">
              <tr>
                <td style="background:#0b3a2e;padding:22px 28px;color:#ffffff">
                  <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;opacity:0.8">CloudGen Technologies</div>
                  <div style="font-size:24px;font-weight:700;margin-top:4px">Daily visitor report</div>
                  <div style="font-size:13px;margin-top:6px;opacity:0.9">${escapeHtml(date)} · ${escapeHtml(generated)}</div>
                </td>
              </tr>
              <tr>
                <td style="padding:22px 20px 8px">
                  <p style="margin:0 8px 14px;color:#5c6b7a;font-size:13px">Google Analytics for ${escapeHtml(site.url)}. Counts every visit, including people who browsed and left without chatting.</p>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      ${kpiCell("Users today", String(today.activeUsers), deltaLabel(today.activeUsers, yesterday.activeUsers))}
                      ${kpiCell("Sessions", String(today.sessions), `${yesterday.sessions} yesterday`)}
                      ${kpiCell("Page views", String(today.screenPageViews), `${yesterday.screenPageViews} yesterday`)}
                      ${kpiCell("Top country", topCountry ? topCountry.label : "—", topCountry ? `${topCountry.value} users` : "No visits yet")}
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td style="padding:8px 28px 6px">
                  <h3 style="margin:12px 0 8px;font-size:16px">Last 30 minutes (page views)</h3>
                  ${regionChart(report.realtime, "No page views in the last 30 minutes.")}
                  <h3 style="margin:18px 0 8px;font-size:16px">Countries visiting today</h3>
                  ${regionChart(report.countries, "No country visits recorded yet today.")}
                </td>
              </tr>
              <tr>
                <td style="padding:8px 28px 6px">
                  <h3 style="margin:12px 0 8px;font-size:16px">Visitors over the last 7 days</h3>
                  ${dayChart(report)}
                </td>
              </tr>
              <tr>
                <td style="padding:8px 28px 6px">
                  <h3 style="margin:12px 0 8px;font-size:16px">Cities today</h3>
                  ${barChart(report.cities, "No city visits recorded yet today.")}
                </td>
              </tr>
              <tr>
                <td style="padding:8px 28px 6px">
                  <h3 style="margin:12px 0 8px;font-size:16px">Pages viewed today</h3>
                  ${barChart(report.pages, "No page views recorded yet today.")}
                </td>
              </tr>
              <tr>
                <td style="padding:8px 28px 18px">
                  <h3 style="margin:12px 0 8px;font-size:16px">How visitors arrived today</h3>
                  ${barChart(report.channels, "No channel rows yet today.")}
                  <h3 style="margin:18px 0 8px;font-size:16px">Devices today</h3>
                  ${barChart(report.devices, "No device rows yet today.")}
                  <p style="margin:16px 0 0;color:#5c6b7a;font-size:12px">Today is still in progress, and Google Analytics can take a few hours to add visits to the daily totals. Yesterday: ${yesterday.activeUsers} users, ${yesterday.sessions} sessions, average visit ${escapeHtml(formatDuration(yesterday.averageSessionDurationSec))}, bounce rate ${escapeHtml(formatPct(yesterday.bounceRate))}. Engaged sessions today: ${today.engagedSessions}. Average visit today: ${escapeHtml(formatDuration(today.averageSessionDurationSec))}.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>
  `;

  return { subject, text, html };
}

export async function sendVisitorDailyReport(report: GaVisitorReport) {
  const { subject, text, html } = formatVisitorDailyReport(report);
  const to = dailyDigestRecipients(process.env.VISITOR_REPORT_TO);
  return sendSimpleEmail({
    to,
    cc: dailyEmailCc(),
    subject,
    text,
    html,
    priority: "transactional",
    kind: "visitor-daily",
  });
}

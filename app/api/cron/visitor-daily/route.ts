import { NextResponse } from "next/server";
import { fetchGaVisitorReport, gaReportConfigured } from "@/lib/gaReport";
import { mailConfigured } from "@/lib/mail";
import { sendVisitorDailyReport } from "@/lib/visitorDailyReport";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/**
 * Daily visitor report from Google Analytics.
 * Emails sales@ the country, page, and traffic chart for the day.
 * Schedule: vercel.json → 0 9 * * * (2:30 PM IST)
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const report = gaReportConfigured()
    ? await fetchGaVisitorReport()
    : {
        configured: false,
        propertyId: null,
        error: "GA4_PROPERTY_ID or GA_SERVICE_ACCOUNT_JSON is not set",
        today: null,
        yesterday: null,
        daily: [],
        countries: [],
        cities: [],
        pages: [],
        channels: [],
        devices: [],
        realtime: [],
      };

  let mail: { sent: boolean; provider: string } = {
    sent: false,
    provider: "none",
  };
  if (mailConfigured()) {
    mail = await sendVisitorDailyReport(report);
  }

  return NextResponse.json({
    ok: Boolean(report.today) && mail.sent,
    analytics: {
      configured: report.configured,
      error: report.error,
      today: report.today,
      yesterday: report.yesterday,
      countries: report.countries,
      realtime: report.realtime,
      pages: report.pages.slice(0, 5),
    },
    mail,
  });
}

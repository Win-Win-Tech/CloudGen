import type { Metadata } from "next";
import { SeoDashboardLive } from "@/components/SeoDashboardLive";
import { SeoDashboardRefresh } from "@/components/SeoDashboardRefresh";
import {
  formatDashboardIst,
  SeoDashboardReport,
  type SeoDashboardView,
} from "@/components/SeoDashboardReport";
import { latestSeoRuns, type SeoDashboardRun } from "@/lib/seoDashboard";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "SEO dashboard",
  robots: { index: false, follow: false },
};

function viewSecret() {
  return process.env.CRON_SECRET?.trim() || "";
}

function toView(run: SeoDashboardRun): SeoDashboardView {
  return {
    id: run.id,
    mode: run.mode,
    checkedAt: run.checkedAt,
    ok: run.ok,
    issueCount: run.issueCount,
    objectives: run.objectives,
    notes: run.notes,
  };
}

export default async function SeoDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>;
}) {
  const params = await searchParams;
  const key = params.key?.trim() || "";
  const secret = viewSecret();

  if (!secret || key !== secret) {
    return (
      <main className="shell py-16">
        <h1 className="display text-3xl font-extrabold">SEO dashboard</h1>
        <p className="mt-3 max-w-xl text-[var(--steel)]">
          This report is private. Open it with your cron key:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg border border-[var(--line)] bg-white p-4 text-sm">
          {`${site.url}/seo-dashboard?key=YOUR_CRON_SECRET`}
        </pre>
      </main>
    );
  }

  let runs: SeoDashboardRun[] = [];
  let error = "";
  try {
    runs = await latestSeoRuns();
  } catch (err) {
    error = err instanceof Error ? err.message : "Could not read SEO pipeline history";
  }
  const latest = runs[0];
  const live = !latest;

  return (
    <main className="bg-[var(--paper)] pb-16">
      <section className="border-b border-[var(--line)] bg-white py-10">
        <div className="shell">
          <p className="eyebrow">Internal SEO report</p>
          <h1 className="display mt-2 text-3xl font-extrabold sm:text-4xl">
            SEO dashboard
          </h1>
          <p className="mt-3 max-w-2xl text-[var(--steel)]">
            Latest stored result from the SEO pipeline, including competitor research,
            backlinks, rank tracking, Semrush and AI visibility.
          </p>
          <div className="mt-4">
            <SeoDashboardRefresh live={live} />
          </div>
        </div>
      </section>

      <div className="shell mt-10">
        {error && !latest ? (
          <p className="mb-4 text-[var(--steel)]">{error}</p>
        ) : null}
        {latest ? <SeoDashboardReport run={toView(latest)} /> : <SeoDashboardLive accessKey={key} />}

        {runs.length > 1 ? (
          <section className="mt-10">
            <h2 className="display text-2xl font-extrabold">Recent runs</h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-[var(--paper)] text-[var(--steel)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Checked (IST)</th>
                    <th className="px-4 py-3 font-medium">Mode</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Issues</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((run) => (
                    <tr key={run.id} className="border-t border-[var(--line)]">
                      <td className="px-4 py-3">{formatDashboardIst(run.checkedAt)}</td>
                      <td className="px-4 py-3">{run.mode}</td>
                      <td className="px-4 py-3">{run.ok ? "OK" : "Needs attention"}</td>
                      <td className="px-4 py-3">{run.issueCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}

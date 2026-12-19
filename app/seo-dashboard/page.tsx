import type { Metadata } from "next";
import { SeoDashboardRefresh } from "@/components/SeoDashboardRefresh";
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

function formatIst(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <span className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2">
      {label}: <strong>{value}</strong>
    </span>
  );
}

function Report({ run }: { run: SeoDashboardRun }) {
  const objectives = run.objectives;
  if (!objectives) {
    return <p className="mt-4 text-[var(--steel)]">This run has no stored report.</p>;
  }
  const ranks = objectives.ranks;
  const competitors = objectives.competitors;
  const backlinks = objectives.backlinks;
  const ai = objectives.aiVisibility;
  const performance = objectives.performance;

  return (
    <div className="mt-8 space-y-8">
      <div className="flex flex-wrap gap-3 text-sm">
        <Stat label="Mode" value={run.mode} />
        <Stat label="Status" value={run.ok ? "OK" : "Needs attention"} />
        <Stat label="Checked" value={formatIst(run.checkedAt)} />
        <Stat label="Issues" value={run.issueCount} />
        <Stat label="Users yesterday" value={performance?.yesterdayUsers ?? "n/a"} />
        <Stat label="GSC clicks" value={performance?.gscClicks ?? "n/a"} />
        <Stat
          label="Ranks visible"
          value={ranks ? `${ranks.visible}/${ranks.tracked}` : "n/a"}
        />
        <Stat
          label="AI mentions"
          value={ai ? `${ai.mentions}/${ai.checked}` : "n/a"}
        />
      </div>

      <section>
        <h2 className="display text-2xl font-extrabold">Rank tracking</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[var(--paper)] text-[var(--steel)]">
              <tr>
                <th className="px-4 py-3 font-medium">Keyword</th>
                <th className="px-4 py-3 font-medium">Region</th>
                <th className="px-4 py-3 font-medium">Position</th>
                <th className="px-4 py-3 font-medium">Change</th>
                <th className="px-4 py-3 font-medium">Impressions</th>
              </tr>
            </thead>
            <tbody>
              {(ranks?.rows || []).length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-[var(--steel)]" colSpan={5}>
                    No rank rows in this run.
                  </td>
                </tr>
              ) : (
                ranks?.rows.map((row) => (
                  <tr key={row.keyword} className="border-t border-[var(--line)]">
                    <td className="px-4 py-3">{row.keyword}</td>
                    <td className="px-4 py-3 uppercase">{row.region}</td>
                    <td className="px-4 py-3">
                      {row.position === null ? "Not visible" : row.position.toFixed(1)}
                    </td>
                    <td className="px-4 py-3">
                      {row.change === null ? "—" : row.change.toFixed(1)}
                    </td>
                    <td className="px-4 py-3">{row.impressions}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="display text-2xl font-extrabold">Competitor keyword research</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {(competitors?.pages || []).map((page) => (
            <article
              key={page.name}
              className="rounded-xl border border-[var(--line)] bg-white p-4"
            >
              <h3 className="font-semibold">{page.name}</h3>
              <p className="mt-1 text-sm text-[var(--steel)]">
                {page.ok ? page.title || page.url : page.error || "Not read"}
              </p>
              <p className="mt-3 text-sm">
                Overlap: {page.overlap?.length ? page.overlap.join("; ") : "None"}
              </p>
              <p className="mt-2 text-sm">
                Gaps: {page.gaps?.length ? page.gaps.join("; ") : "None"}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="display text-2xl font-extrabold">Backlink analysis</h2>
        <p className="mt-2 text-sm text-[var(--steel)]">
          Referral domains from GA4. A full link index needs DataForSEO.
        </p>
        <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[var(--paper)] text-[var(--steel)]">
              <tr>
                <th className="px-4 py-3 font-medium">Domain</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Sessions</th>
              </tr>
            </thead>
            <tbody>
              {(backlinks?.rows || []).length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-[var(--steel)]" colSpan={3}>
                    No referral domains in this run.
                  </td>
                </tr>
              ) : (
                backlinks?.rows.map((row) => (
                  <tr key={`${row.source}-${row.domain}`} className="border-t border-[var(--line)]">
                    <td className="px-4 py-3">{row.domain}</td>
                    <td className="px-4 py-3">{row.source}</td>
                    <td className="px-4 py-3">{row.sessions}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="display text-2xl font-extrabold">AI visibility</h2>
        <div className="mt-4 space-y-3">
          {(ai?.rows || []).length === 0 ? (
            <p className="text-sm text-[var(--steel)]">
              {ai?.notes?.[0] || "No AI visibility rows in this run."}
            </p>
          ) : (
            ai?.rows.map((row) => (
              <article
                key={`${row.region}-${row.prompt}`}
                className="rounded-xl border border-[var(--line)] bg-white p-4"
              >
                <p className="text-sm font-semibold uppercase">{row.region}</p>
                <p className="mt-1 text-sm">{row.prompt}</p>
                <p className="mt-2 text-sm">
                  {row.mentioned ? "CloudGen or SmartPatrol named" : "Not named"}
                </p>
              </article>
            ))
          )}
        </div>
      </section>

      <section>
        <h2 className="display text-2xl font-extrabold">Notes</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[var(--steel)]">
          {run.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>
    </div>
  );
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
            backlinks, rank tracking and AI visibility.
          </p>
          <div className="mt-4">
            <SeoDashboardRefresh />
          </div>
        </div>
      </section>

      <div className="shell mt-10">
        {error ? <p className="text-[var(--steel)]">{error}</p> : null}
        {!error && !latest ? (
          <p className="text-[var(--steel)]">
            No pipeline run is stored yet. Run the monitor or full pipeline once, then
            reload this page.
          </p>
        ) : null}
        {latest ? <Report run={latest} /> : null}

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
                      <td className="px-4 py-3">{formatIst(run.checkedAt)}</td>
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

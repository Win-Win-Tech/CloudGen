export type SeoDashboardView = {
  id: string;
  mode: string;
  checkedAt: string;
  ok: boolean;
  issueCount: number;
  objectives: {
    performance?: {
      yesterdayUsers?: number | null;
      gscClicks?: number | null;
    } | null;
    ranks?: {
      visible: number;
      tracked: number;
      rows: Array<{
        keyword: string;
        region: string;
        position: number | null;
        change: number | null;
        impressions: number;
      }>;
    } | null;
    competitors?: {
      pages: Array<{
        name: string;
        url: string;
        ok: boolean;
        title?: string;
        error?: string;
        overlap?: string[];
        gaps?: string[];
      }>;
    } | null;
    backlinks?: {
      rows: Array<{
        domain: string;
        source: string;
        sessions: number;
      }>;
    } | null;
    aiVisibility?: {
      mentions: number;
      checked: number;
      notes?: string[];
      rows: Array<{
        region: string;
        prompt: string;
        mentioned: boolean;
      }>;
    } | null;
    semrush?: {
      configured: boolean;
      projectId: number | null;
      projectName?: string;
      markets: Array<{
        country: string;
        rank?: number;
        organicPositions?: number;
        organicTraffic?: number;
        error?: string;
      }>;
      keywords: Array<{
        country: string;
        keyword: string;
        position: number | null;
        previousPosition: number | null;
        volume: number | null;
        url?: string;
      }>;
      backlinks?: {
        score?: number;
        backlinks?: number;
        referringDomains?: number;
      };
      siteAudit?: {
        stage?: string;
        pagesCrawled?: number;
        pagesLimit?: number;
      };
      notes?: string[];
    } | null;
  } | null;
  notes: string[];
};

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

export function SeoDashboardReport({ run }: { run: SeoDashboardView }) {
  const objectives = run.objectives;
  if (!objectives) {
    return <p className="mt-4 text-[var(--steel)]">This run has no stored report.</p>;
  }
  const ranks = objectives.ranks;
  const competitors = objectives.competitors;
  const backlinks = objectives.backlinks;
  const ai = objectives.aiVisibility;
  const performance = objectives.performance;
  const semrush = objectives.semrush;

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
        <Stat
          label="Semrush project"
          value={semrush?.projectId ?? (semrush?.configured ? "none" : "off")}
        />
        <Stat
          label="Semrush referring domains"
          value={semrush?.backlinks?.referringDomains ?? "n/a"}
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
        <h2 className="display text-2xl font-extrabold">Semrush</h2>
        <p className="mt-2 text-sm text-[var(--steel)]">
          {semrush?.configured
            ? `Domain snapshot for cloudgentechnologies.com${semrush.projectName ? ` · ${semrush.projectName}` : ""}.`
            : semrush?.notes?.[0] || "Semrush is not connected for this run."}
        </p>
        <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[var(--paper)] text-[var(--steel)]">
              <tr>
                <th className="px-4 py-3 font-medium">Market</th>
                <th className="px-4 py-3 font-medium">Rank</th>
                <th className="px-4 py-3 font-medium">Organic positions</th>
                <th className="px-4 py-3 font-medium">Estimated visits</th>
              </tr>
            </thead>
            <tbody>
              {(semrush?.markets || []).length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-[var(--steel)]" colSpan={4}>
                    No Semrush market rows in this run.
                  </td>
                </tr>
              ) : (
                semrush?.markets.map((market) => (
                  <tr key={market.country} className="border-t border-[var(--line)]">
                    <td className="px-4 py-3 uppercase">{market.country}</td>
                    <td className="px-4 py-3">{market.error || market.rank || "n/a"}</td>
                    <td className="px-4 py-3">{market.organicPositions ?? "n/a"}</td>
                    <td className="px-4 py-3">{market.organicTraffic ?? "n/a"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[var(--paper)] text-[var(--steel)]">
              <tr>
                <th className="px-4 py-3 font-medium">Keyword</th>
                <th className="px-4 py-3 font-medium">Market</th>
                <th className="px-4 py-3 font-medium">Position</th>
                <th className="px-4 py-3 font-medium">Volume</th>
              </tr>
            </thead>
            <tbody>
              {(semrush?.keywords || []).length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-[var(--steel)]" colSpan={4}>
                    No Semrush keyword rows in this run.
                  </td>
                </tr>
              ) : (
                semrush?.keywords.map((row) => (
                  <tr key={`${row.country}-${row.keyword}`} className="border-t border-[var(--line)]">
                    <td className="px-4 py-3">{row.keyword}</td>
                    <td className="px-4 py-3 uppercase">{row.country}</td>
                    <td className="px-4 py-3">{row.position ?? "n/a"}</td>
                    <td className="px-4 py-3">{row.volume ?? "n/a"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {semrush?.siteAudit ? (
          <p className="mt-3 text-sm text-[var(--steel)]">
            Site Audit {semrush.siteAudit.stage || "unknown"} · crawled{" "}
            {semrush.siteAudit.pagesCrawled ?? 0}/{semrush.siteAudit.pagesLimit ?? "n/a"} pages.
          </p>
        ) : null}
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

export function formatDashboardIst(iso: string) {
  return formatIst(iso);
}

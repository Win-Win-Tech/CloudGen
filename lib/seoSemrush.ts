/**
 * Semrush snapshot for the SEO pipeline and dashboard.
 * Daily reads stay on low-cost endpoints. Site Audit report bodies cost
 * 10,000 API units, so the pipeline only reads free audit progress.
 */

import {
  SEMRUSH_DOMAIN,
  SemrushApiError,
  semrushConfigured,
  semrushProjectId,
  semrushRequest,
  unwrapData,
} from "@/lib/semrush";

export type SemrushMarketSummary = {
  country: string;
  device: "DESKTOP";
  month?: string;
  rank?: number;
  organicPositions?: number;
  organicTraffic?: number;
  error?: string;
};

export type SemrushKeywordRow = {
  country: string;
  keyword: string;
  position: number | null;
  previousPosition: number | null;
  volume: number | null;
  url?: string;
};

export type SemrushReport = {
  configured: boolean;
  domain: string;
  projectId: number | null;
  projectName?: string;
  markets: SemrushMarketSummary[];
  keywords: SemrushKeywordRow[];
  backlinks?: {
    score?: number;
    backlinks?: number;
    referringDomains?: number;
    newBacklinks?: number;
    lostBacklinks?: number;
  };
  siteAudit?: {
    stage?: string;
    pagesCrawled?: number;
    pagesLimit?: number;
  };
  notes: string[];
  error?: string;
};

type ProjectRow = {
  project_id?: number;
  project_name?: string;
  domain?: string;
};

type DomainSummary = {
  rank?: number;
  month?: string;
  metrics?: {
    organic_positions?: number;
    organic_traffic?: number;
  };
  organic_positions?: number;
  organic_traffic?: number;
};

type OrganicKeyword = {
  keyword?: string;
  position?: number;
  position_previous?: number;
  volume?: number;
  url?: string;
};

type BacklinkOverview = {
  score?: number;
  backlinks_count?: number;
  domains_count?: number;
  new_count?: number;
  lost_count?: number;
};

type AuditProgress = {
  stage?: string;
  pages_crawled?: number;
  pages_limit?: number;
};

const MARKETS = ["in", "us", "gb", "au", "ae", "my"] as const;

function keywordLimit() {
  const raw = Number(process.env.SEMRUSH_KEYWORD_LIMIT || "15");
  if (!Number.isFinite(raw)) return 15;
  return Math.min(25, Math.max(5, Math.round(raw)));
}

function noteError(notes: string[], label: string, err: unknown) {
  const message =
    err instanceof SemrushApiError
      ? err.message
      : err instanceof Error
        ? err.message
        : "request failed";
  notes.push(`${label}: ${message}`);
}

async function listProjects() {
  const payload = await semrushRequest<{ data?: ProjectRow[] }>(
    "/apis/v4/projects/v1/projects",
    { query: { scope: "ALL", limit: 100, offset: 0 } },
  );
  return unwrapData(payload) || [];
}

function matchProject(projects: ProjectRow[]) {
  const wanted = SEMRUSH_DOMAIN.replace(/^www\./, "");
  return projects.find((project) => {
    const domain = (project.domain || "").replace(/^www\./, "").toLowerCase();
    return domain === wanted;
  });
}

async function domainSummary(country: string): Promise<SemrushMarketSummary> {
  try {
    const payload = await semrushRequest<{ data?: DomainSummary } | DomainSummary>(
      "/apis/v4/domain-analytics/v1/domain-summaries/monthly",
      {
        query: {
          url: SEMRUSH_DOMAIN,
          scope: "ROOT_DOMAIN",
          country,
          device_type: "DESKTOP",
          fields: "rank,month,organic_traffic,organic_positions",
        },
      },
    );
    const data = unwrapData(payload);
    return {
      country,
      device: "DESKTOP",
      month: data.month,
      rank: data.rank,
      organicPositions: data.metrics?.organic_positions ?? data.organic_positions,
      organicTraffic: data.metrics?.organic_traffic ?? data.organic_traffic,
    };
  } catch (err) {
    return {
      country,
      device: "DESKTOP",
      error: err instanceof Error ? err.message : "Domain summary failed",
    };
  }
}

async function organicKeywords(country: string, limit: number): Promise<SemrushKeywordRow[]> {
  const payload = await semrushRequest<{ data?: OrganicKeyword[] }>(
    "/apis/v4/domain-analytics/v1/organic-search/keywords/monthly",
    {
      query: {
        url: SEMRUSH_DOMAIN,
        scope: "ROOT_DOMAIN",
        country,
        device_type: "DESKTOP",
        position_type: "ORGANIC",
        order_by: "traffic",
        direction: "DESC",
        limit,
        fields: "keyword,position,position_previous,volume,url",
      },
    },
  );
  const rows = unwrapData(payload) || [];
  return rows
    .filter((row) => row.keyword)
    .map((row) => ({
      country,
      keyword: row.keyword || "",
      position: row.position ?? null,
      previousPosition: row.position_previous ?? null,
      volume: row.volume ?? null,
      url: row.url,
    }));
}

async function backlinkOverview() {
  const payload = await semrushRequest<{ data?: BacklinkOverview } & BacklinkOverview>(
    "/apis/v4/backlinks/v1/overview",
    {
      query: {
        url: SEMRUSH_DOMAIN,
        scope: "ROOT_DOMAIN",
        fields: "score,backlinks_count,domains_count,new_count,lost_count",
      },
    },
  );
  const data = unwrapData(payload);
  return {
    score: data.score,
    backlinks: data.backlinks_count,
    referringDomains: data.domains_count,
    newBacklinks: data.new_count,
    lostBacklinks: data.lost_count,
  };
}

async function auditProgress(projectId: number) {
  const payload = await semrushRequest<{ data?: AuditProgress }>(
    `/apis/v4/site-audit/v1/campaigns/${projectId}/progress`,
  );
  const data = unwrapData(payload);
  return {
    stage: data.stage,
    pagesCrawled: data.pages_crawled,
    pagesLimit: data.pages_limit,
  };
}

export async function runSemrushReport(): Promise<SemrushReport> {
  const notes: string[] = [];
  if (!semrushConfigured()) {
    return {
      configured: false,
      domain: SEMRUSH_DOMAIN,
      projectId: null,
      markets: [],
      keywords: [],
      notes: [
        "Semrush is not connected. Set SEMRUSH_API_KEY (v4) and optionally SEMRUSH_PROJECT_ID, then run npm run semrush:setup.",
      ],
    };
  }

  let projectId = semrushProjectId();
  let projectName: string | undefined;
  try {
    const projects = await listProjects();
    const matched = matchProject(projects);
    if (matched?.project_id) {
      projectId = matched.project_id;
      projectName = matched.project_name;
      notes.push(
        `Semrush project ${matched.project_name || matched.project_id} covers ${matched.domain || SEMRUSH_DOMAIN}.`,
      );
    } else if (projectId) {
      notes.push(`Using SEMRUSH_PROJECT_ID ${projectId}.`);
    } else {
      notes.push(
        "No Semrush project matches cloudgentechnologies.com. Run npm run semrush:setup with a read-and-write API key.",
      );
    }
  } catch (err) {
    noteError(notes, "Semrush project list", err);
  }

  const markets = await Promise.all(MARKETS.map((country) => domainSummary(country)));
  for (const market of markets) {
    if (market.error) notes.push(`Semrush ${market.country.toUpperCase()}: ${market.error}`);
    else {
      notes.push(
        `Semrush ${market.country.toUpperCase()} desktop: rank ${market.rank ?? "n/a"}, ${market.organicPositions ?? 0} organic position(s), ${market.organicTraffic ?? 0} estimated visit(s).`,
      );
    }
  }

  const keywords: SemrushKeywordRow[] = [];
  const limit = keywordLimit();
  for (const country of ["in", "us"] as const) {
    try {
      keywords.push(...(await organicKeywords(country, country === "in" ? limit : Math.min(8, limit))));
    } catch (err) {
      noteError(notes, `Semrush organic keywords ${country.toUpperCase()}`, err);
    }
  }

  let backlinks: SemrushReport["backlinks"];
  try {
    backlinks = await backlinkOverview();
    notes.push(
      `Semrush backlinks: score ${backlinks.score ?? "n/a"}, ${backlinks.referringDomains ?? 0} referring domain(s), ${backlinks.backlinks ?? 0} link(s).`,
    );
  } catch (err) {
    noteError(notes, "Semrush backlinks", err);
  }

  let siteAudit: SemrushReport["siteAudit"];
  if (projectId) {
    try {
      siteAudit = await auditProgress(projectId);
      notes.push(
        `Semrush Site Audit ${siteAudit.stage || "unknown"} · crawled ${siteAudit.pagesCrawled ?? 0}/${siteAudit.pagesLimit ?? "n/a"} pages.`,
      );
    } catch (err) {
      noteError(notes, "Semrush Site Audit progress", err);
    }
  }

  const okMarkets = markets.filter((market) => !market.error);
  return {
    configured: true,
    domain: SEMRUSH_DOMAIN,
    projectId,
    projectName,
    markets,
    keywords,
    backlinks,
    siteAudit,
    notes,
    error: okMarkets.length ? undefined : markets[0]?.error,
  };
}

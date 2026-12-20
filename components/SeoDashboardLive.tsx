"use client";

import { useEffect, useState } from "react";
import {
  SeoDashboardReport,
  type SeoDashboardView,
} from "@/components/SeoDashboardReport";

type PipelinePayload = {
  error?: string;
  ok?: boolean;
  mode?: string;
  checkedAt?: string;
  issues?: unknown[];
  notes?: string[];
  objectives?: SeoDashboardView["objectives"];
};

function toView(payload: PipelinePayload): SeoDashboardView | null {
  if (!payload.checkedAt || !payload.objectives) return null;
  return {
    id: "live",
    mode: payload.mode || "monitor",
    checkedAt: payload.checkedAt,
    ok: Boolean(payload.ok),
    issueCount: payload.issues?.length || 0,
    objectives: payload.objectives,
    notes: payload.notes || [],
  };
}

export function SeoDashboardLive({ accessKey }: { accessKey: string }) {
  const [run, setRun] = useState<SeoDashboardView | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 290_000);

    async function load() {
      try {
        const response = await fetch(
          `/api/cron/seo-pipeline?mode=monitor&key=${encodeURIComponent(accessKey)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        const payload = (await response.json().catch(() => null)) as PipelinePayload | null;
        if (!response.ok || !payload) {
          setError(payload?.error || "The SEO monitor did not return a report.");
          return;
        }
        const view = toView(payload);
        if (!view) {
          setError("The SEO monitor returned an incomplete report.");
          return;
        }
        setRun(view);
      } catch (err) {
        if (controller.signal.aborted) {
          setError("The SEO monitor took too long. Reload this page to try again.");
        } else {
          setError(err instanceof Error ? err.message : "The SEO monitor could not be loaded.");
        }
      } finally {
        window.clearTimeout(timer);
        setLoading(false);
      }
    }

    void load();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [accessKey]);

  if (loading) {
    return (
      <p className="text-[var(--steel)]">
        No saved report is available, so this page is running the SEO monitor now.
        Rank tracking, competitor research, backlinks and AI visibility will appear
        here when that check finishes.
      </p>
    );
  }

  if (error) {
    return <p className="text-[var(--steel)]">{error}</p>;
  }

  if (!run) {
    return (
      <p className="text-[var(--steel)]">
        The SEO monitor finished without a report. Reload this page to try again.
      </p>
    );
  }

  return (
    <div>
      <p className="text-sm text-[var(--steel)]">
        Showing the monitor report from this visit. The website has no saved pipeline
        history yet.
      </p>
      <SeoDashboardReport run={run} />
    </div>
  );
}

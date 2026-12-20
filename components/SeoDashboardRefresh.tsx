"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function SeoDashboardRefresh({ live = false }: { live?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (live) return;
    const timer = window.setInterval(() => router.refresh(), 60_000);
    return () => window.clearInterval(timer);
  }, [live, router]);
  return (
    <p className="text-sm text-[var(--steel)]">
      {live
        ? "This page runs the SEO monitor when no saved report is available."
        : "This page reloads the latest stored pipeline report every 60 seconds."}
    </p>
  );
}

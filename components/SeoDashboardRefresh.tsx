"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function SeoDashboardRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), 60_000);
    return () => window.clearInterval(timer);
  }, [router]);
  return (
    <p className="text-sm text-[var(--steel)]">
      This page reloads the latest stored pipeline report every 60 seconds.
    </p>
  );
}

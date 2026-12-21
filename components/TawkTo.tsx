"use client";

import { useEffect } from "react";
import { site } from "@/lib/site";

declare global {
  interface Window {
    Tawk_API?: {
    maximize?: () => void;
    toggle?: () => void;
    hideWidget?: () => void;
    showWidget?: () => void;
    onLoad?: () => void;
    onChatMinimized?: () => void;
    onChatHidden?: () => void;
    visitor?: Record<string, string>;
    };
    Tawk_LoadStart?: Date;
    __tawkLoading?: boolean;
    __tawkLoaded?: boolean;
    __tawkFailed?: boolean;
  }
}

function embedSrc() {
  return `https://embed.tawk.to/${site.tawkPropertyId}/${site.tawkWidgetId}`;
}

/**
 * Load Tawk once (safe for React Strict Mode / route changes).
 *
 * Country Restriction in the Tawk dashboard returns HTTP 403 on embed.tawk.to
 * for blocked regions — those visitors never appear in Monitoring and agents
 * get no notifications. Keep Country Restriction OFF (enforced server-side
 * via TAWK_API_KEY + /api/cron/tawk-global when configured).
 */
export function loadTawk(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (!site.tawkPropertyId || !site.tawkWidgetId) return Promise.resolve();

  if (window.__tawkLoaded && window.Tawk_API?.maximize) {
    return Promise.resolve();
  }

  if (window.__tawkFailed) {
    return Promise.reject(new Error("Tawk.to previously failed to load"));
  }

  if (window.__tawkLoading) {
    return new Promise((resolve, reject) => {
      const started = Date.now();
      const check = () => {
        if (window.__tawkLoaded && window.Tawk_API?.maximize) {
          resolve();
          return;
        }
        if (window.__tawkFailed || Date.now() - started > 15000) {
          reject(new Error("Timed out waiting for Tawk.to"));
          return;
        }
        window.setTimeout(check, 100);
      };
      check();
    });
  }

  window.__tawkLoading = true;
  window.Tawk_API = window.Tawk_API || {};
  window.Tawk_LoadStart = window.Tawk_LoadStart || new Date();
  keepTawkBubbleHidden();

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-tawk-embed="true"],script[src*="embed.tawk.to"]`,
    );

    const markReady = () => {
      window.__tawkLoaded = true;
      window.__tawkLoading = false;
      window.__tawkFailed = false;
      hideTawkBubble();
      resolve();
    };

    const markFailed = () => {
      window.__tawkLoading = false;
      window.__tawkFailed = true;
      reject(
        new Error(
          "Failed to load Tawk.to (Country Restriction or domain block)",
        ),
      );
    };

    if (existing) {
      // Head snippet may already be loading — wait for API readiness.
      const started = Date.now();
      const wait = () => {
        if (window.Tawk_API?.maximize) {
          markReady();
          return;
        }
        if (Date.now() - started > 15000) {
          markFailed();
          return;
        }
        window.setTimeout(wait, 100);
      };
      existing.addEventListener("error", markFailed, { once: true });
      wait();
      return;
    }

    const script = document.createElement("script");
    script.async = true;
    script.src = embedSrc();
    script.charset = "UTF-8";
    script.dataset.tawkEmbed = "true";
    // Official Tawk embed attribute.
    script.setAttribute("crossorigin", "*");
    script.onload = markReady;
    script.onerror = markFailed;

    const first = document.getElementsByTagName("script")[0];
    if (first?.parentNode) {
      first.parentNode.insertBefore(script, first);
    } else {
      document.body.appendChild(script);
    }
  });
}

function hideTawkBubble() {
  try {
    window.Tawk_API?.hideWidget?.();
  } catch {
    // The bubble can be hidden again after the chat is closed.
  }
}

function keepTawkBubbleHidden() {
  if (!window.Tawk_API) return;
  window.Tawk_API.onLoad = hideTawkBubble;
  window.Tawk_API.onChatMinimized = hideTawkBubble;
  window.Tawk_API.onChatHidden = hideTawkBubble;
}

export async function openTawkChat() {
  try {
    await loadTawk();
    const tryMaximize = (attempts = 0) => {
      if (window.Tawk_API?.maximize) {
        window.Tawk_API.showWidget?.();
        window.Tawk_API.maximize();
        return;
      }
      if (attempts < 40) {
        window.setTimeout(() => tryMaximize(attempts + 1), 150);
      }
    };
    tryMaximize();
  } catch {
    // Caller shows email fallback when live chat cannot open.
    throw new Error("Tawk unavailable");
  }
}

/**
 * Ensure the Tawk chat widget is active on every page so worldwide visitors
 * register in Monitoring (requires Country Restriction OFF).
 */
export function TawkTo() {
  useEffect(() => {
    if (!site.tawkPropertyId || !site.tawkWidgetId) return;

    let cancelled = false;
    const run = () => {
      if (!cancelled) void loadTawk().catch(() => undefined);
    };

    // Immediate load — no idle delay (short international visits otherwise miss Monitoring).
    run();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}

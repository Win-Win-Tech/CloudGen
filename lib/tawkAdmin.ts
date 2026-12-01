/**
 * Server-side Tawk.to REST helpers.
 *
 * Country Restriction in the Tawk dashboard (Administration → Chat Widget →
 * Availability Restriction) blocks embed.tawk.to for other countries (HTTP 403).
 * Those visitors never appear in Monitoring and agents get no notifications.
 *
 * When TAWK_API_KEY is set (REST API key from tawk profile → Rest API Keys),
 * ensureGlobalVisitorAccess() turns Country Restriction OFF for our widget.
 */

import { site } from "@/lib/site";

const TAWK_API = "https://api.tawk.to/v1";

export type TawkCountryRestriction = {
  enabled: boolean;
  mode: boolean | null;
  items: string[];
};

export type TawkGlobalAccessResult = {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  propertyId: string;
  widgetId: string;
  before?: TawkCountryRestriction;
  after?: TawkCountryRestriction;
  changed?: boolean;
  error?: string;
};

function propertyId() {
  return (
    process.env.TAWK_PROPERTY_ID?.trim() ||
    process.env.NEXT_PUBLIC_TAWK_PROPERTY_ID?.trim() ||
    site.tawkPropertyId
  );
}

function widgetId() {
  return (
    process.env.TAWK_WIDGET_ID?.trim() ||
    process.env.NEXT_PUBLIC_TAWK_WIDGET_ID?.trim() ||
    site.tawkWidgetId
  );
}

function apiKey() {
  return process.env.TAWK_API_KEY?.trim() || "";
}

export function tawkAdminConfigured() {
  return Boolean(apiKey() && propertyId() && widgetId());
}

function authHeader() {
  // Basic auth: API key as username, empty password.
  const token = Buffer.from(`${apiKey()}:`, "utf8").toString("base64");
  return `Basic ${token}`;
}

async function tawkPost<T>(
  method: string,
  body: Record<string, unknown>,
): Promise<{ ok: boolean; data?: T; error?: string; raw?: unknown }> {
  const res = await fetch(`${TAWK_API}/${method}`, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    return { ok: false, error: `HTTP ${res.status} (non-JSON)` };
  }

  const envelope = json as { ok?: boolean; data?: T; error?: string };
  if (!res.ok || envelope.ok === false) {
    return {
      ok: false,
      error: envelope.error || `HTTP ${res.status}`,
      raw: json,
    };
  }
  return { ok: true, data: envelope.data, raw: json };
}

type WidgetRestrictions = {
  restrictions?: {
    country?: {
      enabled?: boolean;
      conditions?: {
        mode?: boolean;
        items?: string[];
      };
    };
  };
};

function readCountry(widget: WidgetRestrictions | undefined): TawkCountryRestriction {
  const country = widget?.restrictions?.country;
  return {
    enabled: Boolean(country?.enabled),
    mode:
      typeof country?.conditions?.mode === "boolean"
        ? country.conditions.mode
        : null,
    items: Array.isArray(country?.conditions?.items)
      ? country.conditions.items.map(String)
      : [],
  };
}

/**
 * Disable Chat Widget → Country Restriction so visitors worldwide load the
 * embed, appear in Monitoring, and trigger agent notifications.
 */
export async function ensureGlobalVisitorAccess(): Promise<TawkGlobalAccessResult> {
  const pid = propertyId();
  const wid = widgetId();

  if (!apiKey()) {
    return {
      ok: false,
      skipped: true,
      reason: "TAWK_API_KEY not set",
      propertyId: pid,
      widgetId: wid,
    };
  }

  const got = await tawkPost<WidgetRestrictions>("widgets.get", {
    propertyId: pid,
    widgetId: wid,
    fields: ["id", "propertyId", "name", "enabled", "restrictions"],
  });

  if (!got.ok || !got.data) {
    return {
      ok: false,
      propertyId: pid,
      widgetId: wid,
      error: got.error || "widgets.get failed",
    };
  }

  const before = readCountry(got.data);
  if (!before.enabled) {
    return {
      ok: true,
      propertyId: pid,
      widgetId: wid,
      before,
      after: before,
      changed: false,
    };
  }

  const updated = await tawkPost<unknown>("widgets.update", {
    propertyId: pid,
    widgetId: wid,
    widget: {
      restrictions: {
        country: {
          enabled: false,
          conditions: {
            mode: before.mode ?? true,
            items: before.items,
          },
        },
      },
    },
  });

  if (!updated.ok) {
    return {
      ok: false,
      propertyId: pid,
      widgetId: wid,
      before,
      error: updated.error || "widgets.update failed",
    };
  }

  const verify = await tawkPost<WidgetRestrictions>("widgets.get", {
    propertyId: pid,
    widgetId: wid,
    fields: ["id", "restrictions"],
  });
  const after = readCountry(verify.data);

  return {
    ok: !after.enabled,
    propertyId: pid,
    widgetId: wid,
    before,
    after,
    changed: true,
    error: after.enabled
      ? "Country Restriction still enabled after update"
      : undefined,
  };
}

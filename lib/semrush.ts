/**
 * Semrush API v4 client.
 * Auth: Authorization: Apikey <SEMRUSH_API_KEY>
 * Docs: https://developer.semrush.com/api/v4/
 */

const SEMRUSH_API = "https://api.semrush.com";

export const SEMRUSH_DOMAIN = "cloudgentechnologies.com";
export const SEMRUSH_WWW_DOMAIN = "www.cloudgentechnologies.com";

export function semrushApiKey() {
  return process.env.SEMRUSH_API_KEY?.trim() || "";
}

export function semrushConfigured() {
  return Boolean(semrushApiKey());
}

export function semrushProjectId() {
  const raw = process.env.SEMRUSH_PROJECT_ID?.trim();
  if (!raw) return null;
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : null;
}

type SemrushErrorBody = {
  error?: { message?: string; retryable?: boolean } | string;
  message?: string;
  meta?: { success?: boolean; status_code?: number };
};

export class SemrushApiError extends Error {
  status: number;
  retryable: boolean;

  constructor(message: string, status: number, retryable = false) {
    super(message);
    this.name = "SemrushApiError";
    this.status = status;
    this.retryable = retryable;
  }
}

function errorMessage(body: SemrushErrorBody, status: number) {
  if (typeof body.error === "string" && body.error) return body.error;
  if (body.error && typeof body.error === "object" && body.error.message) {
    return body.error.message;
  }
  if (body.message) return body.message;
  return `Semrush HTTP ${status}`;
}

export async function semrushRequest<T>(
  path: string,
  init: {
    method?: "GET" | "POST" | "PATCH";
    query?: Record<string, string | number | undefined>;
    body?: unknown;
  } = {},
): Promise<T> {
  const key = semrushApiKey();
  if (!key) {
    throw new SemrushApiError("SEMRUSH_API_KEY is not set", 0);
  }

  const url = new URL(path.startsWith("http") ? path : `${SEMRUSH_API}${path}`);
  for (const [name, value] of Object.entries(init.query || {})) {
    if (value === undefined || value === "") continue;
    url.searchParams.set(name, String(value));
  }

  const res = await fetch(url, {
    method: init.method || "GET",
    headers: {
      Authorization: `Apikey ${key}`,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(25_000),
  });

  const text = await res.text();
  let json: (T & SemrushErrorBody) | null = null;
  if (text) {
    try {
      json = JSON.parse(text) as T & SemrushErrorBody;
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const retryable =
      Boolean(json && typeof json.error === "object" && json.error?.retryable) ||
      res.status === 429 ||
      res.status >= 500;
    throw new SemrushApiError(
      json ? errorMessage(json, res.status) : `Semrush HTTP ${res.status}`,
      res.status,
      retryable,
    );
  }

  if (!json) {
    throw new SemrushApiError("Semrush returned a non-JSON response", res.status);
  }
  return json;
}

export function unwrapData<T>(payload: { data?: T } | T): T {
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

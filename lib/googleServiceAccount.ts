import { readFileSync } from "node:fs";

export type GoogleServiceAccount = {
  type?: string;
  project_id?: string;
  client_email?: string;
  private_key?: string;
  [key: string]: unknown;
};

function parse(raw: string): GoogleServiceAccount | null {
  const value = raw.trim();
  if (!value) return null;
  for (const candidate of [value, Buffer.from(value, "base64").toString("utf8")]) {
    try {
      const parsed = JSON.parse(candidate) as GoogleServiceAccount;
      if (parsed && typeof parsed === "object" && parsed.client_email && parsed.private_key) {
        return { ...parsed, private_key: parsed.private_key.replace(/\\n/g, "\n") };
      }
    } catch {
      // Try the next encoding.
    }
  }
  return null;
}

/** Shared Google service account for GA4, Search Console and PageSpeed. */
export function googleServiceAccount(): GoogleServiceAccount | null {
  const inline =
    process.env.GA_SERVICE_ACCOUNT_JSON?.trim() ||
    process.env.GSC_SERVICE_ACCOUNT_JSON?.trim() ||
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (inline) {
    const parsed = parse(inline);
    if (parsed) return parsed;
  }
  const file = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (!file) return null;
  try {
    return parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

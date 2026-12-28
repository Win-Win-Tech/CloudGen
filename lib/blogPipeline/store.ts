import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { sql } from "@/lib/db";

/**
 * Without DATABASE_URL the database lives in memory. On a long-running server
 * such as the VPS, blog posts are also written to disk so they survive restarts.
 */
const COLUMNS = [
  "id",
  "slug",
  "solution_id",
  "region",
  "title",
  "description",
  "date_key",
  "reading_minutes",
  "keywords_json",
  "related_slugs_json",
  "sections_json",
  "campaign_theme",
  "image_path",
  "image_alt",
  "pipeline",
  "meta_json",
  "facebook_post_id",
  "youtube_video_id",
  "created_at",
] as const;

type StoredRow = Record<(typeof COLUMNS)[number], string | number | null>;

export function blogFileStoreDir(): string | null {
  if (process.env.DATABASE_URL?.trim()) return null;
  const configured = process.env.BLOG_STORE_DIR?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production" || process.env.VERCEL) return null;
  if (process.env.NEXT_PHASE === "phase-production-build") return null;
  return path.join(os.homedir(), ".cloudgen-data", "blog");
}

const shared = globalThis as typeof globalThis & { __cloudgenBlogHydrated?: Promise<void> };

function fileFor(dir: string, id: string) {
  return path.join(dir, `${id.replace(/[^a-zA-Z0-9_-]/g, "_")}.json`);
}

async function hydrate(dir: string) {
  const files = (await readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith(".json")).sort();
  for (const file of files) {
    let row: StoredRow;
    try {
      row = JSON.parse(await readFile(path.join(dir, file), "utf8")) as StoredRow;
    } catch {
      continue;
    }
    if (!row?.id || !row.slug) continue;
    await sql(
      `INSERT INTO daily_blog_posts (${COLUMNS.join(", ")})
       VALUES (${COLUMNS.map((_, i) => `$${i + 1}`).join(", ")})
       ON CONFLICT DO NOTHING`,
      COLUMNS.map((c) => row[c] ?? null),
    );
  }
}

export async function ensureBlogStore() {
  const dir = blogFileStoreDir();
  if (!dir) return;
  shared.__cloudgenBlogHydrated ??= hydrate(dir).catch((err: unknown) => {
    shared.__cloudgenBlogHydrated = undefined;
    throw err;
  });
  await shared.__cloudgenBlogHydrated;
}

export async function persistBlogRow(slug: string) {
  const dir = blogFileStoreDir();
  if (!dir) return;
  const rows = await sql<StoredRow>(
    `SELECT ${COLUMNS.join(", ")} FROM daily_blog_posts WHERE slug = $1 AND pipeline IS NOT NULL`,
    [slug],
  );
  const row = rows[0];
  if (!row) return;
  await mkdir(dir, { recursive: true });
  const target = fileFor(dir, String(row.id));
  const tmp = `${target}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(row), "utf8");
  await rename(tmp, target);
}

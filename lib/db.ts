import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import pg from "pg";

// Route handlers and pages can load separate copies of this module, so share one connection.
const shared = globalThis as typeof globalThis & {
  __cloudgenDb?: { pool?: pg.Pool; local?: Promise<PGlite>; migrationsReady?: Promise<void> };
};
const dbState = (shared.__cloudgenDb ??= {});

function databaseUrl() {
  return process.env.DATABASE_URL?.trim() ?? "";
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await ensureMigrations();
  const url = databaseUrl();
  if (url !== "") {
    dbState.pool ??= new pg.Pool({ connectionString: url, max: 5 });
    return (await dbState.pool.query(text, params)).rows as T[];
  }
  dbState.local ??= startLocal().catch((error: unknown) => {
    dbState.local = undefined;
    throw error;
  });
  return (await (await dbState.local).query<T>(text, params)).rows;
}

async function migrationFiles() {
  const dir = path.join(process.cwd(), "migrations");
  return (await readdir(dir).catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
}

async function ensureMigrations() {
  dbState.migrationsReady ??= runMigrations().catch((error: unknown) => {
    dbState.migrationsReady = undefined;
    throw error;
  });
  await dbState.migrationsReady;
}

async function runMigrations() {
  const files = await migrationFiles();
  if (!files.length) return;

  const url = databaseUrl();
  if (url !== "") {
    const pool = (dbState.pool ??= new pg.Pool({ connectionString: url, max: 5 }));
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const applied = await pool.query<{ id: string }>(
      `SELECT id FROM schema_migrations`,
    );
    const done = new Set(applied.rows.map((r) => r.id));
    for (const file of files) {
      if (done.has(file)) continue;
      const sqlText = await readFile(
        path.join(process.cwd(), "migrations", file),
        "utf8",
      );
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sqlText);
        await client.query(
          `INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`,
          [file],
        );
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    }
    return;
  }

  // PGlite path is handled in startLocal (fresh DB each process).
}

async function startLocal(): Promise<PGlite> {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  const files = await migrationFiles();
  for (const file of files) {
    await db.exec(
      await readFile(path.join(process.cwd(), "migrations", file), "utf8"),
    );
  }
  return db;
}

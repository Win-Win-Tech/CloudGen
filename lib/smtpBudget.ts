/**
 * Hostinger free/trial mailboxes are capped at ~100 outbound messages / day.
 * Keep bulk outreach under a soft budget and reserve headroom for lead alerts.
 */

import { sql } from "@/lib/db";

export type MailPriority = "transactional" | "bulk";

/** Soft ceiling for all SMTP sends (Hostinger free/trial = 100). */
export function smtpDailyLimit() {
  const raw = Number(process.env.SMTP_DAILY_LIMIT || "90");
  if (!Number.isFinite(raw) || raw < 1) return 90;
  return Math.min(500, Math.floor(raw));
}

/** Messages held back from bulk so leads/demo alerts still deliver. */
export function smtpTransactionalReserve() {
  const raw = Number(process.env.SMTP_RESERVE_TRANSACTIONAL || "15");
  if (!Number.isFinite(raw) || raw < 0) return 15;
  return Math.min(smtpDailyLimit(), Math.floor(raw));
}

function istDayStartIso(date = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  // Asia/Kolkata is UTC+5:30 with no DST.
  return `${day}T00:00:00+05:30`;
}

let memoryCount = 0;
let memoryDay = "";
let rateLimitedUntilMs = 0;

function memoryDayKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

function refreshMemoryDay() {
  const day = memoryDayKey();
  if (memoryDay !== day) {
    memoryDay = day;
    memoryCount = 0;
  }
}

export function markSmtpRateLimited(errorMessage?: string) {
  const msg = errorMessage || "";
  if (
    !/ratelimit|rate limit|sending limit|daily (?:sending )?limit|450|451|452|552|554/i.test(
      msg,
    )
  ) {
    return false;
  }
  // Pause bulk until the next IST midnight.
  const start = new Date(istDayStartIso());
  rateLimitedUntilMs = start.getTime() + 24 * 60 * 60 * 1000;
  console.warn("[smtp-budget] Hostinger/daily limit detected — pausing bulk sends until IST reset");
  return true;
}

export function smtpBudgetPaused() {
  return Date.now() < rateLimitedUntilMs;
}

export async function smtpSentToday(): Promise<number> {
  refreshMemoryDay();
  try {
    const rows = await sql<{ c: string }>(
      `SELECT COALESCE(SUM(recipient_count), 0)::text AS c
       FROM smtp_send_log
       WHERE created_at >= $1::timestamptz`,
      [istDayStartIso()],
    );
    const dbCount = Number(rows[0]?.c || 0);
    if (Number.isFinite(dbCount)) {
      memoryCount = Math.max(memoryCount, dbCount);
      return memoryCount;
    }
  } catch {
    // DB optional — fall back to process memory.
  }
  return memoryCount;
}

export async function smtpBudgetStatus() {
  const sent = await smtpSentToday();
  const limit = smtpDailyLimit();
  const reserve = smtpTransactionalReserve();
  const remaining = Math.max(0, limit - sent);
  return {
    sent,
    limit,
    reserve,
    remaining,
    bulkRemaining: Math.max(0, remaining - reserve),
    paused: smtpBudgetPaused(),
  };
}

export async function canSendSmtp(priority: MailPriority = "bulk") {
  if (smtpBudgetPaused() && priority !== "transactional") {
    return {
      ok: false as const,
      reason: "SMTP daily sending limit reached — bulk paused until IST reset",
    };
  }
  const status = await smtpBudgetStatus();
  if (status.sent >= status.limit) {
    return {
      ok: false as const,
      reason: `SMTP daily limit reached (${status.sent}/${status.limit})`,
    };
  }
  if (priority === "bulk" && status.bulkRemaining <= 0) {
    return {
      ok: false as const,
      reason: `SMTP bulk budget exhausted (reserve ${status.reserve} for leads; ${status.sent}/${status.limit} used)`,
    };
  }
  return { ok: true as const, status };
}

export async function recordSmtpSend(opts: {
  priority: MailPriority;
  kind?: string;
  subject?: string;
  recipientCount?: number;
}) {
  const count = Math.max(1, opts.recipientCount || 1);
  refreshMemoryDay();
  memoryCount += count;
  try {
    await sql(
      `INSERT INTO smtp_send_log (id, priority, kind, subject, recipient_count)
       VALUES ($1,$2,$3,$4,$5)`,
      [
        crypto.randomUUID(),
        opts.priority,
        opts.kind || null,
        opts.subject?.slice(0, 240) || null,
        count,
      ],
    );
  } catch {
    // Logging is best-effort; memory counter still protects this process.
  }
}

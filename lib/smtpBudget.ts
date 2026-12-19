/**
 * Hostinger free/trial mailboxes are capped at ~100 outbound messages / rolling day.
 * Keep bulk outreach under a soft budget and reserve headroom for lead alerts.
 */

import { sql } from "@/lib/db";

export type MailPriority = "transactional" | "bulk";

/** Soft ceiling for all SMTP sends (Hostinger free/trial = 100). */
export function smtpDailyLimit() {
  const raw = Number(process.env.SMTP_DAILY_LIMIT || "70");
  if (!Number.isFinite(raw) || raw < 1) return 70;
  return Math.min(500, Math.floor(raw));
}

/** Messages held back from bulk so leads/demo alerts still deliver. */
export function smtpTransactionalReserve() {
  const raw = Number(process.env.SMTP_RESERVE_TRANSACTIONAL || "15");
  if (!Number.isFinite(raw) || raw < 0) return 15;
  return Math.min(smtpDailyLimit(), Math.floor(raw));
}

function rollingWindowStartIso() {
  return new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
}

let memoryCount = 0;
let memoryWindowStart = Date.now() - 24 * 60 * 60 * 1000;
let rateLimitedUntilMs = 0;

function refreshMemoryWindow() {
  const start = Date.now() - 24 * 60 * 60 * 1000;
  if (memoryWindowStart < start - 60 * 60 * 1000) {
    memoryWindowStart = start;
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
  rateLimitedUntilMs = Date.now() + 24 * 60 * 60 * 1000;
  console.warn(
    "[smtp-budget] Hostinger/daily limit detected — pausing bulk sends for 24 hours",
  );
  return true;
}

export function smtpBudgetPaused() {
  return Date.now() < rateLimitedUntilMs;
}

async function countQuery(text: string, params: unknown[] = []) {
  try {
    const rows = await sql<{ c: string }>(text, params);
    const n = Number(rows[0]?.c || 0);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export async function smtpSentToday(): Promise<number> {
  refreshMemoryWindow();
  const since = rollingWindowStartIso();
  const logged = await countQuery(
    `SELECT COALESCE(SUM(recipient_count), 0)::text AS c
     FROM smtp_send_log
     WHERE created_at >= $1::timestamptz`,
    [since],
  );
  const outreach = await countQuery(
    `SELECT COUNT(*)::text AS c
     FROM outreach_sends
     WHERE status = 'sent' AND created_at >= $1::timestamptz`,
    [since],
  );
  const crm = await countQuery(
    `SELECT COUNT(*)::text AS c
     FROM crm_sequence_sends
     WHERE status = 'sent' AND sent_at >= $1::timestamptz`,
    [since],
  );
  // Before this budget existed, outreach/CRM also CC'd sales@, so each send
  // often consumed two Hostinger messages. Use that estimate when the log is empty.
  const legacyEstimate = logged > 0 ? outreach + crm : outreach * 2 + crm * 2;
  const sent = Math.max(memoryCount, logged, legacyEstimate);
  memoryCount = sent;
  return sent;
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
      reason: "SMTP daily sending limit reached — bulk paused for 24 hours",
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
  refreshMemoryWindow();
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
    // Logging is best-effort; reconstructed outreach/CRM counts still protect the mailbox.
  }
}

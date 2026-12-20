/**
 * Hostinger free/trial mailboxes are capped at ~100 outbound messages / rolling day.
 * Website and n8n share sales@, and every automated customer email also copies sales@.
 *
 * Operating ceiling is 90 so the mailbox stays under 100:
 * - website outreach: 10 customers + 10 sales copies = 20
 * - n8n generated leads: 15 customers + 15 sales copies = 30
 * - n8n follow-ups: 5 customers + 5 sales copies = 10
 * - website CRM follow-ups: 5 customers + 5 sales copies = 10
 * - other automatic mail and lead alerts: 20
 */

import { sql } from "@/lib/db";
import { countMailboxSendsLastDay } from "@/lib/smtpMailbox";

export type MailPriority = "transactional" | "bulk";

/** Shared sales@ ceiling. Vercel counts the mailbox, so this includes n8n sends. */
export function smtpDailyLimit() {
  // Always 90. A leftover website-only SMTP_DAILY_LIMIT would block digests after n8n sends.
  return 90;
}

/** Messages held back from bulk so leads/demo alerts still deliver. */
export function smtpTransactionalReserve() {
  const raw = Number(process.env.SMTP_RESERVE_TRANSACTIONAL || "12");
  if (!Number.isFinite(raw) || raw < 0) return 12;
  return Math.min(smtpDailyLimit(), Math.floor(raw));
}

/** Website CRM follow-ups, counted with the sales copy. */
export function crmFollowupDailyLimit() {
  const raw = Number(process.env.CRM_FOLLOWUP_DAILY_LIMIT || "5");
  if (!Number.isFinite(raw) || raw < 0) return 5;
  return Math.min(5, Math.floor(raw));
}

function rollingWindowStartIso() {
  return new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
}

/** Serverless PGlite resets every cold start, so it cannot enforce a 24h Hostinger window. */
export function smtpBudgetStoreReliable() {
  if (process.env.DATABASE_URL?.trim()) return true;
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) return false;
  return true;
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
  void persistPause(rateLimitedUntilMs);
  return true;
}

async function persistPause(untilMs: number) {
  try {
    await sql(
      `INSERT INTO smtp_budget_state (id, paused_until)
       VALUES ('default', $1::timestamptz)
       ON CONFLICT (id) DO UPDATE SET paused_until = EXCLUDED.paused_until`,
      [new Date(untilMs).toISOString()],
    );
  } catch {
    // Pause still applies in this process even if the row cannot be written.
  }
}

export async function smtpBudgetPaused() {
  if (Date.now() < rateLimitedUntilMs) return true;
  try {
    const rows = await sql<{ paused_until: string | Date | null }>(
      `SELECT paused_until FROM smtp_budget_state WHERE id = 'default'`,
    );
    const raw = rows[0]?.paused_until;
    if (!raw) return false;
    const until = new Date(raw).getTime();
    if (Number.isFinite(until) && until > Date.now()) {
      rateLimitedUntilMs = until;
      return true;
    }
  } catch {
    // If pause state cannot be read, keep going and rely on the send counter.
  }
  return false;
}

async function countQuery(text: string, params: unknown[] = []) {
  const rows = await sql<{ c: string }>(text, params);
  const n = Number(rows[0]?.c || 0);
  return Number.isFinite(n) ? n : 0;
}

export async function smtpSentToday(): Promise<number> {
  refreshMemoryWindow();
  if (!smtpBudgetStoreReliable()) {
    const mailbox = await countMailboxSendsLastDay();
    if (mailbox == null) return smtpDailyLimit();
    const sent = Math.max(memoryCount, mailbox);
    memoryCount = sent;
    return sent;
  }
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
    paused: await smtpBudgetPaused(),
    storeReliable: smtpBudgetStoreReliable(),
  };
}

export async function canSendSmtp(priority: MailPriority = "bulk") {
  if (!smtpBudgetStoreReliable() && priority === "bulk") {
    const mailbox = await countMailboxSendsLastDay();
    if (mailbox == null) {
      return {
        ok: false as const,
        reason:
          "Sales mailbox send count could not be read — bulk paused to protect the Hostinger 100/day cap",
      };
    }
  }
  if ((await smtpBudgetPaused()) && priority !== "transactional") {
    return {
      ok: false as const,
      reason: "SMTP daily sending limit reached — bulk paused for 24 hours",
    };
  }
  let status;
  try {
    status = await smtpBudgetStatus();
  } catch {
    if (priority === "bulk") {
      return {
        ok: false as const,
        reason: "SMTP send log could not be read — bulk paused",
      };
    }
    status = {
      sent: memoryCount,
      limit: smtpDailyLimit(),
      reserve: smtpTransactionalReserve(),
      remaining: Math.max(0, smtpDailyLimit() - memoryCount),
      bulkRemaining: 0,
      paused: await smtpBudgetPaused(),
      storeReliable: smtpBudgetStoreReliable(),
    };
  }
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

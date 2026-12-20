/**
 * Unified CRM ledger: outreach sends + follow-ups + lead nurture emails with dates.
 */

import { sql } from "@/lib/db";
import { smartPatrolPricingSubject } from "@/lib/emailSubject";

export type CrmEmailRow = {
  source: "outreach" | "lead-nurture";
  kind: string;
  email: string;
  fullName: string | null;
  organization: string | null;
  subject: string | null;
  status: string;
  stepKey: string | null;
  segmentKey: string | null;
  provider: string | null;
  error: string | null;
  sentAt: string;
};

function asIso(value: unknown) {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export async function listCrmEmails(opts?: {
  limit?: number;
  sinceDays?: number;
}) {
  const limit = Math.min(Math.max(opts?.limit ?? 100, 1), 500);
  const sinceDays = Math.min(Math.max(opts?.sinceDays ?? 30, 1), 365);

  const outreach = await sql<{
    email: string;
    full_name: string | null;
    organization: string | null;
    subject: string | null;
    status: string;
    kind: string | null;
    step_key: string | null;
    segment_key: string | null;
    provider: string | null;
    error: string | null;
    created_at: string;
  }>(
    `SELECT email, full_name, organization, subject, status,
            kind, step_key, segment_key, provider, error, created_at
     FROM outreach_sends
     WHERE created_at >= NOW() - ($1::int * INTERVAL '1 day')
     ORDER BY created_at DESC
     LIMIT $2`,
    [sinceDays, limit],
  ).catch(() => []);

  const nurture = await sql<{
    email: string;
    full_name: string;
    organization: string | null;
    step_key: string;
    status: string;
    provider: string | null;
    error: string | null;
    sent_at: string;
  }>(
    `SELECT c.email, c.full_name, c.organization, s.step_key, s.status,
            s.provider, s.error, s.sent_at
     FROM crm_sequence_sends s
     JOIN crm_contacts c ON c.id = s.contact_id
     WHERE s.sent_at >= NOW() - ($1::int * INTERVAL '1 day')
     ORDER BY s.sent_at DESC
     LIMIT $2`,
    [sinceDays, limit],
  ).catch(() => []);

  const rows: CrmEmailRow[] = [
    ...outreach.map((r) => ({
      source: "outreach" as const,
      kind: r.kind || "initial",
      email: r.email,
      fullName: r.full_name,
      organization: r.organization,
      subject: r.subject,
      status: r.status,
      stepKey: r.step_key,
      segmentKey: r.segment_key,
      provider: r.provider,
      error: r.error,
      sentAt: asIso(r.created_at),
    })),
    ...nurture.map((r) => ({
      source: "lead-nurture" as const,
      kind: "followup",
      email: r.email,
      fullName: r.full_name,
      organization: r.organization,
      subject: smartPatrolPricingSubject(r.organization || r.full_name),
      status: r.status,
      stepKey: r.step_key,
      segmentKey: null,
      provider: r.provider,
      error: r.error,
      sentAt: asIso(r.sent_at),
    })),
  ].sort((a, b) => (a.sentAt < b.sentAt ? 1 : -1));

  return rows.slice(0, limit);
}

export async function listScheduledFollowups(limit = 50) {
  return sql<{
    email: string;
    full_name: string | null;
    organization: string | null;
    step_key: string;
    due_at: string;
    status: string;
  }>(
    `SELECT email, full_name, organization, step_key, due_at, status
     FROM outreach_followups
     WHERE status = 'scheduled'
     ORDER BY due_at ASC
     LIMIT $1`,
    [limit],
  ).catch(() => []);
}

export async function crmEmailStats(days = 30) {
  const outreach = await sql<{ kind: string; status: string; c: string }>(
    `SELECT COALESCE(kind, 'initial') AS kind, status, count(*)::text AS c
     FROM outreach_sends
     WHERE created_at >= NOW() - ($1::int * INTERVAL '1 day')
     GROUP BY 1, 2`,
    [days],
  ).catch(() => []);

  const nurture = await sql<{ status: string; c: string }>(
    `SELECT status, count(*)::text AS c
     FROM crm_sequence_sends
     WHERE sent_at >= NOW() - ($1::int * INTERVAL '1 day')
     GROUP BY 1`,
    [days],
  ).catch(() => []);

  const scheduled = await sql<{ c: string }>(
    `SELECT count(*)::text AS c FROM outreach_followups WHERE status = 'scheduled'`,
  ).catch(() => [{ c: "0" }]);

  return {
    days,
    outreach: outreach.map((r) => ({
      kind: r.kind,
      status: r.status,
      count: Number(r.c),
    })),
    leadNurture: nurture.map((r) => ({
      status: r.status,
      count: Number(r.c),
    })),
    scheduledFollowups: Number(scheduled[0]?.c || 0),
  };
}

export async function todaysEmailActivity() {
  const outreachToday = await sql<{
    email: string;
    full_name: string | null;
    organization: string | null;
    subject: string | null;
    status: string;
    kind: string | null;
    step_key: string | null;
    created_at: string;
  }>(
    `SELECT email, full_name, organization, subject, status, kind, step_key, created_at
     FROM outreach_sends
     WHERE created_at >= date_trunc('day', NOW() AT TIME ZONE 'Asia/Kolkata')
       AT TIME ZONE 'Asia/Kolkata'
       AND COALESCE(segment_key, '') <> 'ledger'
       AND COALESCE(subject, '') <> 'already sent'
     ORDER BY created_at ASC`,
  ).catch(() => []);

  const nurtureToday = await sql<{
    email: string;
    full_name: string;
    organization: string | null;
    step_key: string;
    status: string;
    sent_at: string;
  }>(
    `SELECT c.email, c.full_name, c.organization, s.step_key, s.status, s.sent_at
     FROM crm_sequence_sends s
     JOIN crm_contacts c ON c.id = s.contact_id
     WHERE s.sent_at >= date_trunc('day', NOW() AT TIME ZONE 'Asia/Kolkata')
       AT TIME ZONE 'Asia/Kolkata'
     ORDER BY s.sent_at ASC`,
  ).catch(() => []);

  const upcoming = await listScheduledFollowups(20);

  return { outreachToday, nurtureToday, upcoming };
}

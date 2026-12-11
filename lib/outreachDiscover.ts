/**
 * Daily prospect finder: loads public B2B contacts from the target catalog
 * into outreach_prospects (status=approved) for today's segment.
 */

import { createHash } from "node:crypto";
import { sql } from "@/lib/db";
import {
  OUTREACH_TARGET_CATALOG,
  catalogTargetsForCompanyType,
  type OutreachCatalogTarget,
} from "@/lib/outreachTargetCatalog";
import type { OutreachSegment } from "@/lib/outreachSegments";
import { isUnsafeOutboundRecipient } from "@/lib/spamGuard";

export function outreachAutoFindEnabled() {
  const raw = process.env.OUTREACH_AUTO_FIND?.trim().toLowerCase();
  if (raw === "false" || raw === "0" || raw === "off") return false;
  return true;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function prospectId(email: string) {
  return createHash("sha256")
    .update(`outreach:${normalizeEmail(email)}`)
    .digest("hex")
    .slice(0, 24);
}

function scoreTarget(target: OutreachCatalogTarget, segment: OutreachSegment) {
  let score = 0;
  if (target.companyType === segment.companyType) score += 10;
  if (target.industries.includes(segment.industry)) score += 5;
  return score;
}

function rankedTargets(segment: OutreachSegment): OutreachCatalogTarget[] {
  const primary = catalogTargetsForCompanyType(segment.companyType);
  const pool = primary.length >= 3 ? primary : [...OUTREACH_TARGET_CATALOG];
  return [...pool].sort(
    (a, b) => scoreTarget(b, segment) - scoreTarget(a, segment),
  );
}

async function eligibleApprovedCount(segment: OutreachSegment) {
  const rows = await sql<{ c: string }>(
    `SELECT count(*)::text AS c FROM outreach_prospects
     WHERE status = 'approved'
       AND unsubscribed_at IS NULL
       AND company_type = $1
       AND industry = $2
       AND (last_contacted_at IS NULL OR last_contacted_at < NOW() - INTERVAL '14 days')`,
    [segment.companyType, segment.industry],
  );
  return Number(rows[0]?.c || 0);
}

async function upsertCatalogProspect(opts: {
  email: string;
  fullName: string;
  title: string;
  organization: string;
  companyType: string;
  industry: string;
  region: string;
  country: string;
  website: string;
  notes: string;
}) {
  const email = normalizeEmail(opts.email);
  if (isUnsafeOutboundRecipient(email)) {
    throw new Error(`Unsafe email: ${email}`);
  }
  const id = prospectId(email);
  await sql(
    `INSERT INTO outreach_prospects (
      id, email, full_name, title, organization, company_type, industry,
      region, country, website, source, status, notes, updated_at
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'catalog','approved',$11,NOW()
    )
    ON CONFLICT (email) DO UPDATE SET
      full_name = EXCLUDED.full_name,
      title = COALESCE(EXCLUDED.title, outreach_prospects.title),
      organization = EXCLUDED.organization,
      company_type = EXCLUDED.company_type,
      industry = EXCLUDED.industry,
      region = COALESCE(EXCLUDED.region, outreach_prospects.region),
      country = COALESCE(EXCLUDED.country, outreach_prospects.country),
      website = COALESCE(EXCLUDED.website, outreach_prospects.website),
      status = CASE
        WHEN outreach_prospects.status = 'paused' THEN outreach_prospects.status
        WHEN outreach_prospects.unsubscribed_at IS NOT NULL THEN outreach_prospects.status
        ELSE 'approved'
      END,
      source = CASE
        WHEN outreach_prospects.source = 'api' THEN outreach_prospects.source
        ELSE 'catalog'
      END,
      notes = COALESCE(EXCLUDED.notes, outreach_prospects.notes),
      updated_at = NOW()
    WHERE outreach_prospects.unsubscribed_at IS NULL`,
    [
      id,
      email,
      opts.fullName,
      opts.title,
      opts.organization,
      opts.companyType,
      opts.industry,
      opts.region,
      opts.country,
      opts.website,
      opts.notes,
    ],
  );
}

/**
 * Ensure enough approved prospects exist for today's segment.
 */
export async function ensureDailyTargetProspects(
  segment: OutreachSegment,
  need: number,
) {
  if (!outreachAutoFindEnabled() || need <= 0) {
    return { enabled: false, needed: need, added: 0, available: 0 };
  }

  const before = await eligibleApprovedCount(segment);
  if (before >= need) {
    return { enabled: true, needed: need, added: 0, available: before };
  }

  let added = 0;
  const want = Math.max(need * 2, need + 3);
  const seen = new Set<string>();

  for (const target of rankedTargets(segment)) {
    if (added + before >= want) break;
    const email = normalizeEmail(target.email);
    if (seen.has(email)) continue;
    seen.add(email);
    try {
      await upsertCatalogProspect({
        email,
        fullName: target.contactName || `${segment.role} Desk`,
        title: segment.role,
        organization: target.organization,
        companyType: segment.companyType,
        industry: segment.industry,
        region: target.region,
        country: target.country,
        website: target.website,
        notes:
          target.notes ||
          "Auto-approved from public B2B outreach catalog for daily segment rotation",
      });
      added += 1;
    } catch {
      // Skip blocked / invalid rows
    }
  }

  const available = await eligibleApprovedCount(segment);
  return { enabled: true, needed: need, added, available };
}

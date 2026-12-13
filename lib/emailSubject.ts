/** Shared subject for CloudGen sales and daily emails. */
export function smartPatrolPricingSubject(forWhom?: string | null) {
  const who = String(forWhom || "your team").trim() || "your team";
  return `SmartPatrol — free demo & clear pricing for ${who}`;
}

import { BLOG_MARKETS, type BlogMarket } from "@/lib/blogPipeline/markets";
import { BLOG_SOLUTIONS, type BlogSolution } from "@/lib/blogPipeline/solutions";
import { BLOG_FORMATS, type BlogFormat } from "@/lib/blogPipeline/writer";

export type PublishedRef = {
  solutionId: string;
  countrySlug: string;
  format?: string;
  angleId?: string;
};

/** Interleave regions in proportion to their size so consecutive posts move around the map. */
export function marketOrder(markets: BlogMarket[] = BLOG_MARKETS): BlogMarket[] {
  const groups = (["APAC", "EMEA", "North America"] as const).map((region) =>
    markets.filter((m) => m.region === region),
  );
  const keyed = groups.flatMap((group, g) =>
    group.map((market, i) => ({ market, key: (i + 0.5) / group.length + g * 1e-4 })),
  );
  return keyed.sort((a, b) => a.key - b.key).map((k) => k.market);
}

const MARKETS = marketOrder();

function lastSeen(history: PublishedRef[], pick: (r: PublishedRef) => string | undefined) {
  const seen = new Map<string, number>();
  history.forEach((r, i) => {
    const key = pick(r);
    if (key) seen.set(key, i);
  });
  return seen;
}

function leastRecent<T>(items: T[], key: (t: T) => string, seen: Map<string, number>) {
  return items
    .map((item, i) => ({ item, i, at: seen.get(key(item)) ?? -1 }))
    .sort((a, b) => a.at - b.at || a.i - b.i)
    .map((x) => x.item);
}

export type BlogSlot = {
  solution: BlogSolution;
  market: BlogMarket;
  format: BlogFormat;
  angleId: string;
};

/**
 * Choose the next solution/country pairs. `history` is oldest first.
 * Every solution and every country is covered before repeats, and a pair is
 * not reused until all pairs have been published.
 */
export function nextBlogSlots(history: PublishedRef[], count: number, blockedSolutions: string[] = []): BlogSlot[] {
  const working = [...history];
  const slots: BlogSlot[] = [];
  const blocked = new Set(blockedSolutions);
  const totalPairs = BLOG_SOLUTIONS.length * MARKETS.length;

  for (let n = 0; n < count; n++) {
    let used = new Set(working.map((r) => `${r.solutionId}|${r.countrySlug}`));
    if (used.size >= totalPairs) {
      const cycleStart = Math.floor(working.length / totalPairs) * totalPairs;
      used = new Set(working.slice(cycleStart).map((r) => `${r.solutionId}|${r.countrySlug}`));
    }
    const solutionSeen = lastSeen(working, (r) => r.solutionId);
    const marketSeen = lastSeen(working, (r) => r.countrySlug);
    const previous = working[working.length - 1];
    const previousRegion = MARKETS.find((m) => m.slug === previous?.countrySlug)?.region;

    const solutions = leastRecent(
      BLOG_SOLUTIONS.filter((s) => !blocked.has(s.id)),
      (s) => s.id,
      solutionSeen,
    );
    let chosen: { solution: BlogSolution; market: BlogMarket } | undefined;
    for (const solution of solutions) {
      const open = MARKETS.filter((m) => !used.has(`${solution.id}|${m.slug}`));
      if (!open.length) continue;
      const ranked = leastRecent(open, (m) => m.slug, marketSeen);
      const best = marketSeen.get(ranked[0]!.slug) ?? -1;
      const market =
        ranked.find((m) => (marketSeen.get(m.slug) ?? -1) === best && m.region !== previousRegion) ?? ranked[0]!;
      chosen = { solution, market };
      break;
    }
    if (!chosen) break;

    const { solution, market } = chosen;
    const formatSeen = lastSeen(working, (r) => r.format);
    const ownHistory = working.filter((r) => r.solutionId === solution.id);
    const ownFormatSeen = lastSeen(ownHistory, (r) => r.format);
    const format = [...BLOG_FORMATS].sort(
      (a, b) =>
        (ownFormatSeen.get(a) ?? -1) - (ownFormatSeen.get(b) ?? -1) ||
        (formatSeen.get(a) ?? -1) - (formatSeen.get(b) ?? -1),
    )[0]!;
    const angleSeen = lastSeen(ownHistory, (r) => r.angleId);
    const angle = leastRecent(solution.angles, (a) => a.id, angleSeen)[0]!;

    slots.push({ solution, market, format, angleId: angle.id });
    blocked.add(solution.id);
    working.push({ solutionId: solution.id, countrySlug: market.slug, format, angleId: angle.id });
  }
  return slots;
}

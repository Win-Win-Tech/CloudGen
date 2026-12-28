import type { SeoSection } from "@/lib/seo";
import { site } from "@/lib/site";
import {
  CLIMATE_NOTE,
  INDUSTRY_LABEL,
  type BlogMarket,
  type Industry,
} from "@/lib/blogPipeline/markets";
import type { BlogAngle, BlogImage, BlogSolution } from "@/lib/blogPipeline/solutions";

export const BLOG_FORMATS = [
  "buyer-guide",
  "rollout-plan",
  "industry-playbook",
  "common-mistakes",
  "operations-checklist",
  "business-case",
] as const;

export type BlogFormat = (typeof BLOG_FORMATS)[number];

export const FORMAT_LABEL: Record<BlogFormat, string> = {
  "buyer-guide": "Buyer's guide",
  "rollout-plan": "Rollout plan",
  "industry-playbook": "Industry playbook",
  "common-mistakes": "Lessons for operators",
  "operations-checklist": "Operations checklist",
  "business-case": "Business case",
};

export type BlogDraft = {
  slug: string;
  dateKey: string;
  solutionId: string;
  countrySlug: string;
  format: BlogFormat;
  angleId: string;
  title: string;
  description: string;
  keywords: string[];
  relatedSlugs: string[];
  sections: SeoSection[];
  takeaways: string[];
  faqs: Array<{ q: string; a: string }>;
  image: BlogImage;
  readingMinutes: number;
  generator: "editorial" | "openai";
};

export function hashString(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Picker {
  private next: () => number;
  constructor(seed: string) {
    this.next = rng(hashString(seed));
  }
  one<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)]!;
  }
  some<T>(items: readonly T[], count: number): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    }
    return copy.slice(0, count);
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function list(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96)
    .replace(/-+$/g, "");
}

export function countWords(sections: SeoSection[]) {
  return sections
    .flatMap((s) => [s.heading, ...s.body])
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

export function readingMinutesFor(sections: SeoSection[]) {
  return Math.max(3, Math.ceil((countWords(sections) + 150) / 200));
}

function trimDescription(text: string) {
  if (text.length <= 160) return text;
  const cut = text.slice(0, 157);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}

type Ctx = {
  s: BlogSolution;
  m: BlogMarket;
  a: BlogAngle;
  p: Picker;
  hub: string;
  hub2: string;
  industry: Industry;
  sector: { plural: string; single: string; focus: string };
};

function sectorFor(s: BlogSolution, m: BlogMarket, p: Picker): Industry {
  if (s.kind === "hospitality") return "hospitality";
  if (s.id === "ppe-compliance-sos") {
    const fit = m.industries.filter((i) =>
      ["manufacturing", "construction", "mining", "energy", "ports", "logistics", "agribusiness"].includes(i),
    );
    return fit.length ? p.one(fit) : "manufacturing";
  }
  if (s.id === "vehicle-overspeed-sos" || s.id === "vehicle-count-sos") {
    const fit = m.industries.filter((i) => i !== "office");
    return p.one(fit.length ? fit : m.industries);
  }
  return p.one(m.industries);
}

function audience(c: Ctx) {
  return c.s.kind === "hospitality" ? c.m.dining : c.sector.plural;
}

function intro(c: Ctx) {
  const { s, m, a, p, hub } = c;
  const who = audience(c);
  return p.one([
    `${a.problem} For ${who} in ${m.place}, that gap shows up in daily operations long before it appears in a monthly report. This article looks at how ${s.phrase} helps with ${a.topic}, and what a team in ${hub} should weigh before adopting it.`,
    `Operators running ${who} in ${m.place} are under steady pressure to do more with the same headcount. ${a.problem} Used well, ${s.phrase} gives managers ${a.outcome}.`,
    `Ask a site manager in ${hub} where time is lost and the answer often involves checks that depend on memory or paper. ${a.problem} The sections below set out a practical view of ${s.phrase} for ${who} in ${m.place}.`,
    `${cap(s.phrase)} is most useful when it solves a specific operating problem. In ${m.place}, one of the clearest opportunities for ${who} is ${a.topic}. ${a.problem}`,
    `Technology decisions on busy sites tend to succeed when they start from the floor rather than the brochure. For ${who} across ${m.place}, ${a.topic} is a sensible place to begin. ${a.problem}`,
  ]);
}

function localContext(c: Ctx): SeoSection {
  const { s, m, p, hub, hub2, sector } = c;
  const climate = CLIMATE_NOTE[m.climate];
  const env =
    s.kind === "hospitality"
      ? p.one([
          `Service peaks vary by venue, so alert timings that suit a business-lunch restaurant in ${hub} may need adjusting elsewhere.`,
          `Venues in ${hub} often combine indoor dining with busier evening trade, and each service period deserves its own threshold.`,
        ])
      : s.kind === "mobile"
        ? climate.device
        : climate.camera;
  const second =
    hub2 !== hub
      ? p.one([
          `A rollout that begins in ${hub} can be reused in ${hub2}, provided local supervisors are allowed to adjust schedules and alert routing.`,
          `Teams spread between ${hub} and ${hub2} gain the most when both sites follow the same definitions and reporting.`,
          `If you operate in both ${hub} and ${hub2}, compare results side by side after the first month to see which settings travel well.`,
        ])
      : p.one([
          `Starting with a single site in ${hub} keeps the pilot small enough to manage closely.`,
          `Proving the workflow at one ${hub} location gives you a reference point for later sites.`,
        ]);
  const focus =
    s.kind === "hospitality"
      ? `For ${m.dining}, the practical test is whether the floor team notices fewer missed tasks during its busiest hour.`
      : `For ${sector.single}, the priorities are usually ${sector.focus}. Configure ${s.phrase} around those priorities first.`;
  return {
    heading: p.one([
      `The operating picture in ${m.place}`,
      `What shapes adoption in ${m.place}`,
      `Local considerations for teams in ${m.place}`,
      `Why context matters in ${m.place}`,
    ]),
    body: [`${m.note} ${focus}`, `${env} ${second}`],
  };
}

function howItWorks(c: Ctx, count = 3): SeoSection {
  const { s, p } = c;
  const caps = p.some(s.capabilities, count);
  return {
    heading: p.one([
      `How ${s.product} works`,
      `What ${s.product} does on site`,
      `Inside ${s.product}`,
      `The core capabilities`,
    ]),
    body: [s.summary, ...caps.map((x) => `${x.title}: ${x.body}`)],
  };
}

function scenario(c: Ctx): SeoSection {
  const { s, a, p, hub, sector } = c;
  const where = s.kind === "hospitality" ? `a busy restaurant in ${hub}` : `${sector.single} in ${hub}`;
  const capability = p.one(s.capabilities);
  const metric = p.one(s.metrics);
  return {
    heading: p.one([
      `A practical example in ${hub}`,
      `What this looks like on a normal day`,
      `An illustrative scenario`,
      `From alert to action`,
    ]),
    body: [
      `Consider ${where}. ${a.problem} Once ${s.product} is in place, the team works differently. ${capability.body}`,
      `The supervisor on duty reviews what came in, deals with anything outstanding and notes the cause. Over a few weeks, tracking ${metric} shows whether the change is delivering ${a.outcome}.`,
    ],
  };
}

function privacy(c: Ctx): SeoSection {
  const { s, m, p } = c;
  const law = m.privacy
    ? `In ${m.place}, review the deployment against ${m.privacy} with your legal or privacy adviser.`
    : `Check the data protection and employment rules that apply in ${m.place} with a local adviser before launch.`;
  return {
    heading: p.one([
      `Privacy and governance in ${m.place}`,
      `Handling data responsibly`,
      `Governance questions to settle early`,
    ]),
    body: [`${s.dataNote} ${law}`],
  };
}

function measures(c: Ctx): SeoSection {
  const { s, p, a } = c;
  const chosen = p.some(s.metrics, 3);
  return {
    heading: p.one([`What to measure`, `Metrics worth tracking`, `How to tell whether it is working`]),
    body: [
      `Record a baseline before launch so the pilot has something fair to be compared with. Three measures are a good start:`,
      ...chosen.map((x) => `• ${cap(x)}`),
      p.one([
        `Review these figures with the people who run the site. The aim is ${a.outcome}; if progress stalls, adjust the configuration before expanding.`,
        `Look at the trend over several weeks rather than a single day. Share what you find with supervisors in ${c.hub} and agree one change at a time.`,
        `Keep the review short and regular. A ten-minute weekly check is usually enough to confirm you are getting ${a.outcome}.`,
      ]),
    ],
  };
}

function rollout(c: Ctx): SeoSection {
  const { s, p } = c;
  return {
    heading: p.one([`A phased rollout`, `Steps for a controlled launch`, `Putting it into practice`]),
    body: s.rollout.map((step, i) => `Step ${i + 1}: ${step}`),
  };
}

function pitfalls(c: Ctx, count: number): SeoSection {
  const { s, p } = c;
  return {
    heading: p.one([`Mistakes to avoid`, `Where projects go wrong`, `Common pitfalls and how to prevent them`]),
    body: p.some(s.mistakes, count).map((x) => `${x.mistake}. ${x.fix}`),
  };
}

function evaluation(c: Ctx): SeoSection {
  const { s, p, m } = c;
  return {
    heading: p.one([`Questions to ask any supplier`, `How to compare options`, `An evaluation scorecard`]),
    body: [
      `Before committing, ask each vendor to demonstrate the workflow using a realistic example from your own operation in ${m.place}.`,
      ...p.some(s.criteria, 4).map((q) => `• ${q}`),
    ],
  };
}

function commercial(c: Ctx): SeoSection {
  const { s, m, p } = c;
  const price = s.quoteOnly
    ? `${s.product} is scoped and quoted per site, based on the cameras and coverage you need.`
    : `Current packages are listed on the SmartPatrol pricing page, and the team can confirm what fits a deployment in ${m.place}.`;
  return {
    heading: p.one([`Next steps`, `Getting started with ${site.product}`, `Where to go from here`]),
    body: [
      p.one([
        `${price} A short demo using your own site layout is the quickest way to judge fit.`,
        `Bring a floor plan, your current process and the main problem you want to solve to a demo. ${price}`,
        `The most useful next step is to see ${s.product} configured for a site like yours in ${c.hub}. ${price}`,
      ]),
    ],
  };
}

function businessCase(c: Ctx): SeoSection {
  const { s, a, p, m } = c;
  const [m1, m2] = p.some(s.metrics, 2);
  return {
    heading: p.one([`Building the business case`, `Where the value comes from`, `Making the case internally`]),
    body: [
      `The strongest case for ${s.phrase} rests on costs you can already see: supervisor time spent checking, delays at busy moments and disputes caused by missing records.`,
      `Put a figure on ${m1} and ${m2} today, then agree the improvement you expect from a pilot in ${m.place}.`,
      `Frame the result in operational terms. The goal is ${a.outcome}, and that is what the pilot should be judged on.`,
    ],
  };
}

function checklist(c: Ctx): SeoSection {
  const { s, p } = c;
  return {
    heading: p.one([`Daily and weekly operating checklist`, `A routine for supervisors`, `Keeping the system healthy`]),
    body: [
      `• Each shift: confirm the right person is receiving alerts and knows how to respond.`,
      `• Each day: review ${s.metrics[0]} and clear outstanding exceptions.`,
      `• Each week: look for patterns in ${s.metrics[1]}.`,
      `• Each month: recheck ${s.kind === "mobile" ? "user lists, site settings and device condition" : "camera views, lighting and alert thresholds"}.`,
      `• Each quarter: confirm access rights and retention settings still match policy.`,
    ],
  };
}

const INDUSTRY_ADVICE: Record<Industry, string> = {
  manufacturing: "Production schedules leave little slack, so introduce changes between shifts and make sure line supervisors know what to do when an exception appears.",
  logistics: "Volumes swing with delivery windows. Test the setup during the busiest inbound period, when pressure on staff and systems is highest.",
  office: "Employees and tenants expect a smooth arrival. Keep each interaction brief and make sure reception staff can explain the process confidently.",
  residential: "Residents judge security by how it affects daily life. Brief the residents' committee early and keep the experience simple for families and frequent guests.",
  healthcare: "Clinical work comes first. Agree with department heads where monitoring is appropriate and keep procedures unobtrusive for patients and families.",
  education: "Campuses mix open public areas with spaces that need tighter control. Separate those zones clearly and involve the staff responsible for student welfare.",
  retail: "Trading hours and tenant needs shape the day. Coordinate with store managers so new procedures support trading rather than interrupt it.",
  energy: "Safety and permit systems already govern much of the work. Fit the new process into those existing controls and involve the HSE lead from the start.",
  construction: "Site layouts and crews change quickly. Choose a setup that can be moved or updated as the project progresses.",
  mining: "Distances are long and conditions are demanding. Confirm connectivity and assign a local owner who can resolve issues without waiting for head office.",
  ports: "Operations rarely stop. Plan installation around vessel and truck schedules and coordinate with terminal operations.",
  technology: "Staff will expect a polished, well-explained system. Document how it works and align it with existing IT and security policies.",
  hospitality: "Guests should notice better service, not the technology behind it. Keep staff-facing steps quick and discreet.",
  events: "Demand arrives in bursts. Rehearse the process before a live event and brief temporary staff on the essentials.",
  agribusiness: "Seasonal peaks bring new workers and extra traffic. Prepare onboarding in advance and keep instructions simple for short-term staff.",
};

function industrySection(c: Ctx): SeoSection {
  const { s, m, p, industry, sector } = c;
  const others = m.industries.filter((i) => i !== industry).slice(0, 2).map((i) => INDUSTRY_LABEL[i].plural);
  if (s.kind === "hospitality") {
    return {
      heading: p.one([`Fitting it into restaurant operations`, `Making it work for the floor team`, `Designing around service`]),
      body: [
        INDUSTRY_ADVICE.hospitality,
        `Assign one person per shift to own ${s.phrase} alerts. When that person is busy, a named deputy should take over so that no table waits on an unread notification.`,
        `Use the first month to learn the rhythm of each service. Lunch, dinner and weekend trade often need different thresholds, and adjusting them keeps alerts relevant.`,
      ],
    };
  }
  return {
    heading: p.one([`Applying this to ${sector.plural}`, `Guidance for ${sector.plural}`, `Sector notes for ${sector.plural}`]),
    body: [
      INDUSTRY_ADVICE[industry],
      `Start by mapping where ${s.phrase} touches the working day at ${sector.single}. Identify the busiest hour, the people involved and the decision that needs to be made when something is out of line.`,
      ...(others.length
        ? [`The same approach can be adapted for other settings in ${m.place}, such as ${others.join(" or ")}, with thresholds and responsibilities set for each environment.`]
        : []),
    ],
  };
}

function peopleSection(c: Ctx): SeoSection {
  const { s, p, hub } = c;
  const owner = s.kind === "hospitality" ? "restaurant manager" : s.kind === "camera" ? "security or operations manager" : "site supervisor";
  return {
    heading: p.one([`Who should own what`, `Roles and responsibilities`, `Getting the team on board`]),
    body: [
      p.one([
        `Name one ${owner} as the owner for each site. That person reviews activity, keeps settings current and is the contact for questions from staff.`,
        `Successful sites give ${s.phrase} a clear owner, usually the ${owner}, and a deputy for leave and night shifts.`,
      ]),
      s.kind === "mobile"
        ? `Frontline staff need a short, hands-on briefing on the device they will actually use. Managers in ${hub} need to know which screens to check and when to escalate.`
        : `The people receiving alerts need to understand what each alert means and what response is expected. A one-page response guide at the ${hub} site prevents hesitation.`,
      p.one([
        `Ask for feedback after the first two weeks. Small adjustments suggested by users often decide whether the system becomes part of the routine.`,
        `Recognise teams that use the process well. Adoption improves when staff see that accurate records make their own work easier.`,
      ]),
    ],
  };
}

function titleFor(c: Ctx, format: BlogFormat) {
  const { s, m, a, p, sector } = c;
  const place = m.shortName.length <= 3 ? m.shortName : m.name;
  const where = m.place === m.name ? place : `the ${place}`;
  const topic = a.topic;
  const sectorName = s.kind === "hospitality" ? "restaurants" : sector.plural;
  switch (format) {
    case "buyer-guide":
      return p.one([
        `${s.label} in ${where}: a buyer's guide`,
        `How to choose ${s.phrase} software in ${where}`,
        `Choosing ${s.phrase} for ${sectorName} in ${where}`,
      ]);
    case "rollout-plan":
      return p.one([
        `Rolling out ${s.phrase} in ${where}: a step-by-step plan`,
        `A practical ${s.phrase} rollout plan for sites in ${where}`,
      ]);
    case "industry-playbook":
      return p.one([
        `${s.label} for ${sectorName} in ${where}`,
        `How ${sectorName} in ${where} can use ${s.phrase}`,
      ]);
    case "common-mistakes":
      return p.one([
        `${s.label} in ${where}: mistakes to avoid`,
        `Avoiding common ${s.phrase} mistakes in ${where}`,
      ]);
    case "operations-checklist":
      return p.one([
        `${s.label} checklist for operations teams in ${where}`,
        `Running ${s.phrase} day to day in ${where}`,
      ]);
    case "business-case":
      return p.one([
        `${cap(topic)} with ${s.phrase} in ${where}`,
        `The case for ${s.phrase} in ${where}: ${topic}`,
      ]);
  }
}

function bodyFor(c: Ctx, format: BlogFormat): SeoSection[] {
  const lead: SeoSection = {
    heading: c.p.one([
      `Why ${c.a.topic} matters`,
      `The operational challenge`,
      cap(c.a.topic),
      `The problem on the ground`,
    ]),
    body: [
      intro(c),
      c.p.one([
        `The aim is practical: ${c.a.outcome}. The rest of this guide covers how to get there and what to watch along the way.`,
        `Below, we look at where ${c.s.phrase} fits, how to introduce it and how to judge whether it is paying off.`,
        `This article focuses on decisions an operations lead in ${c.hub} can act on this quarter.`,
      ]),
    ],
  };
  switch (format) {
    case "buyer-guide":
      return [lead, localContext(c), howItWorks(c, 3), evaluation(c), industrySection(c), privacy(c), commercial(c)];
    case "rollout-plan":
      return [lead, localContext(c), howItWorks(c, 2), rollout(c), peopleSection(c), industrySection(c), measures(c), commercial(c)];
    case "industry-playbook":
      return [lead, industrySection(c), localContext(c), howItWorks(c, 3), scenario(c), pitfalls(c, 2), commercial(c)];
    case "common-mistakes":
      return [lead, howItWorks(c, 2), pitfalls(c, 4), localContext(c), peopleSection(c), privacy(c), commercial(c)];
    case "operations-checklist":
      return [lead, howItWorks(c, 2), checklist(c), peopleSection(c), localContext(c), scenario(c), measures(c), commercial(c)];
    case "business-case":
      return [lead, businessCase(c), localContext(c), howItWorks(c, 3), scenario(c), industrySection(c), measures(c), commercial(c)];
  }
}

export function buildEditorialDraft(opts: {
  solution: BlogSolution;
  market: BlogMarket;
  dateKey: string;
  format: BlogFormat;
  angle: BlogAngle;
  variant?: number;
}): BlogDraft {
  const { solution: s, market: m, dateKey, format, angle: a } = opts;
  const p = new Picker(`${dateKey}|${s.id}|${m.slug}|${format}|${a.id}|${opts.variant ?? 0}`);
  const hubs = p.some(m.hubs, 2);
  const industry = sectorFor(s, m, p);
  const c: Ctx = {
    s,
    m,
    a,
    p,
    hub: hubs[0] ?? m.name,
    hub2: hubs[1] ?? hubs[0] ?? m.name,
    industry,
    sector: INDUSTRY_LABEL[industry],
  };
  const title = titleFor(c, format);
  const sections = bodyFor(c, format);
  const longDescription = `${a.problem} See how ${s.phrase} can help ${audience(c)} in ${m.place}.`;
  const description = trimDescription(
    longDescription.length <= 160
      ? longDescription
      : `${cap(a.topic)} with ${s.phrase}: practical guidance for ${audience(c)} in ${m.place}.`,
  );
  const takeaways = [
    `${s.product} can give teams in ${m.place} ${a.outcome}.`,
    p.one(s.rollout),
    `Measure progress by tracking ${p.one(s.metrics)}.`,
  ];
  const faqs = [
    ...p.some(s.faqs, 2),
    {
      q: `Can ${s.phrase} be used in ${m.place}?`,
      a: `Yes. ${site.company} can scope ${s.product} for sites in ${m.place}, including locations such as ${list(m.hubs.slice(0, 2))}. Confirm local privacy and site requirements during the demo.`,
    },
  ];
  return {
    slug: `${slugify(title)}-${dateKey.replace(/-/g, "")}`,
    dateKey,
    solutionId: s.id,
    countrySlug: m.slug,
    format,
    angleId: a.id,
    title,
    description,
    keywords: [
      ...s.keywords.map((k) => `${k} ${m.shortName}`),
      `${s.keywords[0]} ${c.hub}`,
    ],
    relatedSlugs: s.relatedSlugs,
    sections,
    takeaways,
    faqs,
    image: p.one(s.images),
    readingMinutes: readingMinutesFor(sections),
    generator: "editorial",
  };
}

function shingles(text: string) {
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const out = new Set<string>();
  for (let i = 0; i + 2 < words.length; i++) out.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  return out;
}

export function sectionsText(sections: SeoSection[]) {
  return sections.map((s) => `${s.heading} ${s.body.join(" ")}`).join(" ");
}

/** Jaccard similarity of word trigrams, 0 (distinct) to 1 (identical). */
export function similarity(a: string, b: string) {
  const x = shingles(a);
  const y = shingles(b);
  if (!x.size || !y.size) return 0;
  let shared = 0;
  for (const item of x) if (y.has(item)) shared++;
  return shared / (x.size + y.size - shared);
}

export function maxSimilarity(draft: Pick<BlogDraft, "sections">, others: string[]) {
  const text = sectionsText(draft.sections);
  return others.reduce((max, other) => Math.max(max, similarity(text, other)), 0);
}

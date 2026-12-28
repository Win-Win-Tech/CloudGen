import { SEO_COUNTRIES, type SeoCountry } from "@/lib/seoCountries";

export type Industry =
  | "manufacturing"
  | "logistics"
  | "office"
  | "residential"
  | "healthcare"
  | "education"
  | "retail"
  | "energy"
  | "construction"
  | "mining"
  | "ports"
  | "technology"
  | "hospitality"
  | "events"
  | "agribusiness";

export type Climate = "tropical" | "arid" | "temperate" | "cold" | "monsoon";

type MarketProfile = {
  industries: Industry[];
  climate: Climate;
  privacy?: string;
  note: string;
  dining: string;
};

const GDPR = "the GDPR";

const PROFILES: Record<string, MarketProfile> = {
  australia: {
    industries: ["mining", "logistics", "healthcare", "education"],
    climate: "temperate",
    privacy: "the Privacy Act 1988 and the Australian Privacy Principles",
    note: "Many Australian operators run sites spread across several states, so a central team often depends on remote evidence from each location.",
    dining: "city cafés, hotel restaurants and airport dining outlets",
  },
  "new-zealand": {
    industries: ["agribusiness", "hospitality", "logistics", "education"],
    climate: "temperate",
    privacy: "the Privacy Act 2020",
    note: "Lean teams are common in New Zealand, and one facilities manager may cover several properties.",
    dining: "tourism-focused restaurants, hotel dining rooms and city cafés",
  },
  singapore: {
    industries: ["office", "ports", "technology", "residential"],
    climate: "tropical",
    privacy: "the Personal Data Protection Act (PDPA)",
    note: "Singapore's dense commercial and residential buildings put heavy daily traffic through a small number of entrances.",
    dining: "mall restaurants, hotel dining rooms and food courts",
  },
  malaysia: {
    industries: ["manufacturing", "residential", "retail", "ports"],
    climate: "tropical",
    privacy: "the Personal Data Protection Act 2010",
    note: "Malaysian sites range from high-rise condominiums to large industrial parks, and many are guarded by outsourced agencies.",
    dining: "shopping mall restaurants, hotel dining rooms and food courts",
  },
  indonesia: {
    industries: ["manufacturing", "mining", "hospitality", "retail"],
    climate: "tropical",
    privacy: "the Personal Data Protection Law",
    note: "Operations in Indonesia are often spread across islands and cities, which makes consistent reporting between sites valuable.",
    dining: "mall restaurants, resort dining rooms and city cafés",
  },
  philippines: {
    industries: ["office", "residential", "retail", "manufacturing"],
    climate: "tropical",
    privacy: "the Data Privacy Act of 2012",
    note: "Round-the-clock business process offices and busy condominium towers keep Philippine security desks active through the night.",
    dining: "mall restaurants, hotel dining rooms and food courts",
  },
  thailand: {
    industries: ["manufacturing", "hospitality", "healthcare", "retail"],
    climate: "tropical",
    privacy: "the Personal Data Protection Act (PDPA)",
    note: "Thailand combines large industrial estates with a busy tourism and healthcare sector, each with very different peak hours.",
    dining: "hotel restaurants, resort dining rooms and mall food halls",
  },
  vietnam: {
    industries: ["manufacturing", "logistics", "residential", "ports"],
    climate: "tropical",
    privacy: "Vietnam's personal data protection rules",
    note: "Large factory workforces in Vietnam change shifts together, concentrating pressure on gates at fixed times of day.",
    dining: "hotel restaurants, city cafés and mall dining floors",
  },
  japan: {
    industries: ["manufacturing", "office", "logistics", "healthcare"],
    climate: "temperate",
    privacy: "the Act on the Protection of Personal Information (APPI)",
    note: "Japanese operators tend to value documented procedures and consistent service standards across every shift.",
    dining: "hotel restaurants, station-area dining and department store restaurants",
  },
  "south-korea": {
    industries: ["technology", "manufacturing", "residential", "ports"],
    climate: "temperate",
    privacy: "the Personal Information Protection Act (PIPA)",
    note: "High-density apartment complexes and technology campuses in South Korea expect fast, orderly access control.",
    dining: "hotel restaurants, mall dining floors and busy city restaurants",
  },
  "hong-kong": {
    industries: ["office", "residential", "retail", "logistics"],
    climate: "tropical",
    privacy: "the Personal Data (Privacy) Ordinance",
    note: "Hong Kong's vertical buildings concentrate thousands of daily movements into compact lobbies and loading bays.",
    dining: "hotel restaurants, mall dining floors and busy city restaurants",
  },
  taiwan: {
    industries: ["technology", "manufacturing", "healthcare", "logistics"],
    climate: "tropical",
    privacy: "the Personal Data Protection Act",
    note: "Semiconductor and electronics sites in Taiwan treat access to production areas as a core security concern.",
    dining: "hotel restaurants, department store dining and city cafés",
  },
  cambodia: {
    industries: ["manufacturing", "hospitality", "construction", "ports"],
    climate: "tropical",
    note: "Garment factories and growing commercial developments in Cambodia rely on large on-site workforces.",
    dining: "hotel restaurants, resort dining rooms and city cafés",
  },
  myanmar: {
    industries: ["manufacturing", "logistics", "office", "retail"],
    climate: "monsoon",
    note: "Operators in Myanmar often need dependable records even when site conditions and connectivity vary.",
    dining: "hotel restaurants and city dining rooms",
  },
  brunei: {
    industries: ["energy", "office", "healthcare", "education"],
    climate: "tropical",
    note: "Energy facilities and institutional campuses in Brunei place strong emphasis on controlled access.",
    dining: "hotel restaurants and city dining outlets",
  },
  laos: {
    industries: ["energy", "hospitality", "logistics", "mining"],
    climate: "monsoon",
    note: "Sites in Laos can be far from head office, so supervisors benefit from records they can review remotely.",
    dining: "hotel restaurants and tourism-area dining rooms",
  },
  mongolia: {
    industries: ["mining", "construction", "office", "logistics"],
    climate: "cold",
    privacy: "the Law on Protection of Personal Information",
    note: "Remote mining camps and city offices in Mongolia need the same standard of oversight despite very different conditions.",
    dining: "hotel restaurants and city dining rooms",
  },
  "papua-new-guinea": {
    industries: ["mining", "energy", "ports", "residential"],
    climate: "tropical",
    note: "Resource projects and secure compounds in Papua New Guinea depend on clear records of who and what enters a site.",
    dining: "hotel restaurants and compound dining halls",
  },
  fiji: {
    industries: ["hospitality", "ports", "agribusiness", "healthcare"],
    climate: "tropical",
    note: "Fiji's resort and tourism economy makes guest experience and staff coverage central to daily operations.",
    dining: "resort restaurants, hotel dining rooms and beachside venues",
  },
  bangladesh: {
    industries: ["manufacturing", "ports", "residential", "logistics"],
    climate: "monsoon",
    note: "Large garment factories in Bangladesh move thousands of workers through gates at each shift change.",
    dining: "hotel restaurants, city dining rooms and banquet halls",
  },
  "sri-lanka": {
    industries: ["hospitality", "manufacturing", "ports", "agribusiness"],
    climate: "tropical",
    privacy: "the Personal Data Protection Act",
    note: "Sri Lankan operators span tourism, apparel manufacturing and port logistics, often with teams working in more than one language.",
    dining: "resort restaurants, hotel dining rooms and city cafés",
  },
  nepal: {
    industries: ["hospitality", "energy", "healthcare", "education"],
    climate: "monsoon",
    note: "Nepal's terrain means some sites sit well away from the main office, which raises the value of remote oversight.",
    dining: "hotel restaurants, lodge dining rooms and city cafés",
  },
  maldives: {
    industries: ["hospitality", "ports", "construction", "logistics"],
    climate: "tropical",
    note: "Island resorts in the Maldives operate as self-contained sites where staff and supplies arrive by boat or air.",
    dining: "resort restaurants, island hotel dining rooms and beach venues",
  },
  pakistan: {
    industries: ["manufacturing", "residential", "energy", "office"],
    climate: "arid",
    note: "Gated housing schemes and textile mills in Pakistan run busy gates and large guard rosters.",
    dining: "hotel restaurants, banquet halls and city dining rooms",
  },
  "united-arab-emirates": {
    industries: ["office", "residential", "hospitality", "construction"],
    climate: "arid",
    privacy: "the UAE Personal Data Protection Law and applicable free-zone rules",
    note: "The UAE's mixed-use towers, compounds and logistics zones are commonly managed by facilities companies serving several clients.",
    dining: "hotel restaurants, mall dining floors and resort venues",
  },
  "saudi-arabia": {
    industries: ["construction", "energy", "office", "healthcare"],
    climate: "arid",
    privacy: "the Personal Data Protection Law (PDPL)",
    note: "Large development projects in Saudi Arabia bring many contractors onto the same site at once.",
    dining: "hotel restaurants, mall dining floors and family restaurants",
  },
  qatar: {
    industries: ["energy", "events", "office", "residential"],
    climate: "arid",
    privacy: "the Personal Data Privacy Protection Law",
    note: "Compounds, venues and energy sites in Qatar each need clear control over who is present.",
    dining: "hotel restaurants, mall dining floors and waterfront venues",
  },
  kuwait: {
    industries: ["energy", "retail", "residential", "healthcare"],
    climate: "arid",
    note: "Kuwaiti commercial and energy sites often operate through outsourced security and facilities teams.",
    dining: "mall restaurants, hotel dining rooms and city cafés",
  },
  bahrain: {
    industries: ["office", "manufacturing", "hospitality", "residential"],
    climate: "arid",
    privacy: "the Personal Data Protection Law",
    note: "Bahrain's compact business districts mix financial offices, industry and hospitality within a short distance.",
    dining: "hotel restaurants, mall dining floors and city cafés",
  },
  oman: {
    industries: ["ports", "energy", "hospitality", "logistics"],
    climate: "arid",
    privacy: "the Personal Data Protection Law",
    note: "Ports, industrial zones and resorts in Oman are spread along the coast and inland, often far from head office.",
    dining: "resort restaurants, hotel dining rooms and city cafés",
  },
  "united-kingdom": {
    industries: ["office", "logistics", "healthcare", "education"],
    climate: "temperate",
    privacy: "the UK GDPR and the Data Protection Act 2018",
    note: "UK facilities contracts are frequently judged on documented service levels and auditable evidence.",
    dining: "hotel restaurants, restaurant groups and city dining venues",
  },
  ireland: {
    industries: ["technology", "manufacturing", "office", "healthcare"],
    climate: "temperate",
    privacy: GDPR,
    note: "Pharmaceutical plants and data centres in Ireland hold strict expectations for access records.",
    dining: "hotel restaurants, city dining rooms and pub kitchens",
  },
  germany: {
    industries: ["manufacturing", "logistics", "office", "technology"],
    climate: "temperate",
    privacy: "the GDPR and the Federal Data Protection Act",
    note: "German workplaces may need to involve the works council before introducing systems that record employee activity.",
    dining: "hotel restaurants, company canteens and city restaurants",
  },
  france: {
    industries: ["manufacturing", "logistics", "hospitality", "office"],
    climate: "temperate",
    privacy: "the GDPR and CNIL guidance",
    note: "French operators are expected to justify workplace monitoring and keep it proportionate to its purpose.",
    dining: "hotel restaurants, brasseries and restaurant groups",
  },
  netherlands: {
    industries: ["ports", "logistics", "agribusiness", "office"],
    climate: "temperate",
    privacy: GDPR,
    note: "Distribution centres and port facilities in the Netherlands handle continuous flows of drivers and contractors.",
    dining: "hotel restaurants, city dining rooms and company restaurants",
  },
  belgium: {
    industries: ["ports", "logistics", "office", "manufacturing"],
    climate: "temperate",
    privacy: GDPR,
    note: "Belgian sites often serve multilingual teams and international visitors.",
    dining: "hotel restaurants, city dining rooms and company restaurants",
  },
  spain: {
    industries: ["hospitality", "logistics", "agribusiness", "residential"],
    climate: "temperate",
    privacy: "the GDPR and Spain's LOPDGDD",
    note: "Seasonal tourism peaks in Spain can change staffing and footfall sharply within a few weeks.",
    dining: "hotel restaurants, resort dining rooms and city restaurants",
  },
  italy: {
    industries: ["manufacturing", "hospitality", "retail", "logistics"],
    climate: "temperate",
    privacy: "the GDPR and Garante guidance",
    note: "Italian manufacturers and hospitality groups often run several sites with distinct local routines.",
    dining: "hotel restaurants, trattorias and restaurant groups",
  },
  portugal: {
    industries: ["hospitality", "residential", "office", "logistics"],
    climate: "temperate",
    privacy: GDPR,
    note: "Tourism properties and growing business parks in Portugal both depend on reliable front-of-house and security teams.",
    dining: "hotel restaurants, resort dining rooms and city restaurants",
  },
  switzerland: {
    industries: ["office", "manufacturing", "healthcare", "hospitality"],
    climate: "cold",
    privacy: "the Federal Act on Data Protection",
    note: "Swiss organisations tend to expect precise documentation and careful handling of personal data.",
    dining: "hotel restaurants, resort dining rooms and city restaurants",
  },
  austria: {
    industries: ["manufacturing", "hospitality", "office", "logistics"],
    climate: "cold",
    privacy: GDPR,
    note: "Austrian workplaces may require consultation with the works council when introducing employee monitoring tools.",
    dining: "hotel restaurants, alpine resort dining and city cafés",
  },
  sweden: {
    industries: ["manufacturing", "technology", "logistics", "healthcare"],
    climate: "cold",
    privacy: GDPR,
    note: "Swedish employers generally expect transparent processes that staff understand and accept.",
    dining: "hotel restaurants, city dining rooms and workplace restaurants",
  },
  norway: {
    industries: ["energy", "ports", "construction", "office"],
    climate: "cold",
    privacy: "the GDPR as applied in Norway",
    note: "Energy and maritime sites in Norway operate under demanding safety and access requirements.",
    dining: "hotel restaurants, waterfront dining and city restaurants",
  },
  denmark: {
    industries: ["manufacturing", "ports", "logistics", "office"],
    climate: "cold",
    privacy: GDPR,
    note: "Danish organisations often favour simple, well-explained processes over heavy administration.",
    dining: "hotel restaurants, city dining rooms and workplace canteens",
  },
  finland: {
    industries: ["manufacturing", "technology", "logistics", "healthcare"],
    climate: "cold",
    privacy: GDPR,
    note: "Finnish sites can be widely dispersed, making remote visibility useful for central operations teams.",
    dining: "hotel restaurants, city dining rooms and workplace restaurants",
  },
  poland: {
    industries: ["logistics", "manufacturing", "office", "retail"],
    climate: "cold",
    privacy: GDPR,
    note: "Poland's large warehouse and business services sectors run multi-shift operations with frequent contractor traffic.",
    dining: "hotel restaurants, mall dining floors and city restaurants",
  },
  "czech-republic": {
    industries: ["manufacturing", "logistics", "office", "hospitality"],
    climate: "cold",
    privacy: GDPR,
    note: "Automotive and industrial suppliers in Czechia coordinate tightly timed deliveries and shifts.",
    dining: "hotel restaurants, city dining rooms and company canteens",
  },
  romania: {
    industries: ["manufacturing", "technology", "logistics", "retail"],
    climate: "temperate",
    privacy: GDPR,
    note: "Industrial parks and technology offices in Romania are expanding, often with outsourced security teams.",
    dining: "hotel restaurants, mall dining floors and city restaurants",
  },
  greece: {
    industries: ["hospitality", "ports", "retail", "logistics"],
    climate: "temperate",
    privacy: GDPR,
    note: "Seasonal hospitality and port activity in Greece create sharp swings in staffing and visitor numbers.",
    dining: "resort restaurants, hotel dining rooms and waterfront tavernas",
  },
  turkey: {
    industries: ["manufacturing", "hospitality", "construction", "residential"],
    climate: "temperate",
    privacy: "the Law on the Protection of Personal Data (KVKK)",
    note: "Gated residential complexes and industrial zones in Türkiye support large security workforces.",
    dining: "hotel restaurants, resort dining rooms and city restaurants",
  },
  israel: {
    industries: ["technology", "office", "healthcare", "manufacturing"],
    climate: "temperate",
    privacy: "the Protection of Privacy Law",
    note: "Technology campuses and offices in Israel typically expect controlled entry and clear accountability.",
    dining: "hotel restaurants, city dining rooms and workplace cafeterias",
  },
  egypt: {
    industries: ["residential", "construction", "hospitality", "manufacturing"],
    climate: "arid",
    privacy: "the Personal Data Protection Law",
    note: "Large gated communities and new developments in Egypt cover wide areas with many access points.",
    dining: "resort restaurants, hotel dining rooms and city restaurants",
  },
  "south-africa": {
    industries: ["residential", "mining", "logistics", "retail"],
    climate: "temperate",
    privacy: "the Protection of Personal Information Act (POPIA)",
    note: "Estates, business parks and retail centres in South Africa rely heavily on contracted guarding and controlled gates.",
    dining: "hotel restaurants, restaurant groups and mall dining venues",
  },
  nigeria: {
    industries: ["energy", "residential", "office", "manufacturing"],
    climate: "tropical",
    privacy: "the Nigeria Data Protection Act 2023",
    note: "Estates and corporate sites in Nigeria often need dependable gate records despite variable power and connectivity.",
    dining: "hotel restaurants, city dining rooms and restaurant chains",
  },
  kenya: {
    industries: ["office", "residential", "hospitality", "agribusiness"],
    climate: "temperate",
    privacy: "the Data Protection Act 2019",
    note: "Business parks and residential estates in Kenya commonly use outsourced guarding firms.",
    dining: "hotel restaurants, lodge dining rooms and city cafés",
  },
  ghana: {
    industries: ["mining", "ports", "office", "residential"],
    climate: "tropical",
    privacy: "the Data Protection Act 2012",
    note: "Mining, port and commercial sites in Ghana each manage a steady flow of staff and contractors.",
    dining: "hotel restaurants, city dining rooms and restaurant chains",
  },
  morocco: {
    industries: ["manufacturing", "hospitality", "ports", "residential"],
    climate: "temperate",
    privacy: "Law 09-08 on personal data protection",
    note: "Automotive plants, ports and tourism properties in Morocco operate with multilingual teams.",
    dining: "hotel restaurants, resort dining rooms and city restaurants",
  },
  "united-states": {
    industries: ["logistics", "office", "healthcare", "education"],
    climate: "temperate",
    privacy: "applicable state privacy and biometric laws, such as Illinois' BIPA",
    note: "US security providers often manage contracts across many states, each with its own client expectations.",
    dining: "restaurant groups, hotel dining rooms and campus dining halls",
  },
  canada: {
    industries: ["office", "logistics", "energy", "healthcare"],
    climate: "cold",
    privacy: "PIPEDA and provincial privacy laws such as Quebec's Law 25",
    note: "Canadian operators may need to serve bilingual teams and cover long distances between sites.",
    dining: "restaurant groups, hotel dining rooms and campus dining halls",
  },
};

export type BlogMarket = MarketProfile & {
  country: SeoCountry;
  slug: string;
  name: string;
  /** Name for use mid-sentence, e.g. "the United Kingdom". */
  place: string;
  shortName: string;
  region: "APAC" | "EMEA" | "North America";
  hubs: string[];
};

const WITH_ARTICLE = new Set([
  "united-states",
  "united-kingdom",
  "united-arab-emirates",
  "netherlands",
  "philippines",
  "maldives",
  "czech-republic",
]);

export const BLOG_MARKETS: BlogMarket[] = SEO_COUNTRIES.filter(
  (c) =>
    c.region === "apac" ||
    c.region === "emea" ||
    c.slug === "united-states" ||
    c.slug === "canada",
).map((country) => {
  const profile = PROFILES[country.slug] ?? {
    industries: ["office", "logistics", "residential", "retail"],
    climate: "temperate",
    note: `Operators in ${country.name} benefit from consistent records across every site and shift.`,
    dining: "hotel restaurants and city dining rooms",
  };
  return {
    ...profile,
    country,
    slug: country.slug,
    name: country.name,
    place: WITH_ARTICLE.has(country.slug) ? `the ${country.name}` : country.name,
    shortName: country.shortName,
    region:
      country.region === "apac"
        ? "APAC"
        : country.region === "emea"
          ? "EMEA"
          : "North America",
    hubs: country.hubs,
  };
});

export function getBlogMarket(slug: string) {
  return BLOG_MARKETS.find((m) => m.slug === slug);
}

export const INDUSTRY_LABEL: Record<Industry, { plural: string; single: string; focus: string }> = {
  manufacturing: { plural: "manufacturing plants", single: "a manufacturing plant", focus: "shift changes, contractor access and production-floor safety" },
  logistics: { plural: "logistics and distribution centres", single: "a distribution centre", focus: "driver arrivals, loading docks and round-the-clock yard activity" },
  office: { plural: "corporate offices", single: "a corporate office", focus: "lobby traffic, tenant expectations and after-hours access" },
  residential: { plural: "residential communities", single: "a residential community", focus: "resident convenience, guest entry and shared common areas" },
  healthcare: { plural: "hospitals and healthcare sites", single: "a hospital", focus: "patient safety, staff coverage and restricted clinical areas" },
  education: { plural: "schools and campuses", single: "a campus", focus: "student safety, open grounds and busy arrival periods" },
  retail: { plural: "shopping centres", single: "a shopping centre", focus: "public footfall, tenant deliveries and closing-time checks" },
  energy: { plural: "energy facilities", single: "an energy facility", focus: "permit-controlled access, safety compliance and remote assets" },
  construction: { plural: "construction sites", single: "a construction site", focus: "changing crews, subcontractor access and site safety" },
  mining: { plural: "mining operations", single: "a mining operation", focus: "remote crews, strict safety rules and controlled entry" },
  ports: { plural: "ports and terminals", single: "a port terminal", focus: "continuous vehicle flow, contractor access and secure zones" },
  technology: { plural: "technology campuses", single: "a technology campus", focus: "protected areas, employee experience and audit-ready access" },
  hospitality: { plural: "hotels and resorts", single: "a hotel", focus: "guest experience, back-of-house access and seasonal staffing" },
  events: { plural: "event venues", single: "an event venue", focus: "crowd surges, temporary staff and short setup windows" },
  agribusiness: { plural: "agribusiness and food processing sites", single: "a food processing site", focus: "seasonal labour, hygiene zones and vehicle movements" },
};

export const CLIMATE_NOTE: Record<Climate, { device: string; camera: string }> = {
  tropical: {
    device: "Heat, humidity and heavy rain call for weather-resistant checkpoint labels and sheltered spots for phones.",
    camera: "Humidity, glare and sudden downpours can reduce camera clarity, so housings and cleaning schedules deserve attention.",
  },
  arid: {
    device: "High temperatures and dust make shaded check-in points and durable outdoor labels worthwhile.",
    camera: "Dust, heat haze and strong sunlight can affect camera views, so placement and regular lens cleaning matter.",
  },
  temperate: {
    device: "Outdoor checkpoints and devices should be prepared for wet weather and low winter light.",
    camera: "Seasonal changes in daylight and rain on lenses should be considered when positioning cameras.",
  },
  cold: {
    device: "Cold winters drain phone batteries and make outdoor checks harder, so indoor fallback points are useful.",
    camera: "Snow, frost and long dark evenings can obscure camera views, so lighting and heated housings may be needed.",
  },
  monsoon: {
    device: "Monsoon rain makes waterproof labels and covered check-in areas a practical requirement.",
    camera: "Monsoon downpours and low light can reduce visibility, so sheltered camera positions help.",
  },
};

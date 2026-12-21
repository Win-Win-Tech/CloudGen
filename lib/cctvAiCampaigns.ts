/**
 * CCTV AI Surveillance campaign catalog + country SEO helpers.
 * Each campaign is a detection flow that ends in an SOS alert.
 */

import {
  getSeoCountry,
  regionLabel,
  SEO_COUNTRIES,
  type SeoCountry,
} from "@/lib/seoCountries";
import { site } from "@/lib/site";

export type CctvAiCampaign = {
  slug: string;
  title: string;
  shortTitle: string;
  flow: string;
  summary: string;
  audience: string;
  trigger: string;
  problem: string;
  solution: string;
  imageAlt: string;
  steps: Array<{ title: string; body: string }>;
  features: Array<{ title: string; body: string }>;
  faqs: Array<{ q: string; a: string }>;
  keywords: string[];
};

export const CCTV_AI_CAMPAIGNS: CctvAiCampaign[] = [
  {
    slug: "people-incident-sos",
    title: "CCTV AI: People Shouting, Fighting or Falling — SOS Alerts",
    shortTitle: "People incident SOS",
    flow: "CCTV → People Shouting / Fighting / Falling down → Trigger SOS Alerts",
    summary:
      "Fixed cameras watch public and workplace zones for shouting, fighting or a person falling, then raise an SOS alert so security can respond immediately.",
    audience: "Campuses, factories, hospitals, malls, societies and security agencies",
    trigger:
      "An SOS alert is raised when audio or motion patterns match shouting, a physical altercation, or a person falling.",
    problem:
      "Shouting, fighting or a fall is often found only after someone watches the recording.",
    solution:
      "CCTV AI raises an SOS as soon as the camera detects the incident, so security can respond.",
    imageAlt:
      "People shouting, fighting, and a person fallen on the floor, with an SOS alert",
    steps: [
      {
        title: "CCTV observes the zone",
        body: "Existing cameras cover lobbies, corridors, yards and common areas where incidents usually start.",
      },
      {
        title: "Detect shouting, fighting or a fall",
        body: "Vision models look for raised voices, aggressive movement and a person on the ground.",
      },
      {
        title: "Trigger SOS alerts",
        body: "Supervisors and the control room receive an SOS with camera, time and location so response starts at once.",
      },
    ],
    features: [
      {
        title: "Shouting detection",
        body: "Flags sudden loud distress or confrontation audio tied to the nearest camera view.",
      },
      {
        title: "Fighting detection",
        body: "Recognises aggressive group movement and escalates before the incident spreads.",
      },
      {
        title: "Fall detection",
        body: "Spots a person falling or remaining down, useful for elderly care, plants and public floors.",
      },
      {
        title: "SOS to the right desk",
        body: "Alerts reach security, facility and operations contacts with a timestamped event trail.",
      },
    ],
    faqs: [
      {
        q: "Does this replace guards?",
        a: "No. Cameras detect the event and raise SOS alerts so the on-site team can intervene faster.",
      },
      {
        q: "Can alerts go to more than one person?",
        a: "Yes. SOS routing is configured per site for supervisors, control rooms and client contacts.",
      },
    ],
    keywords: [
      "CCTV fight detection SOS",
      "CCTV fall detection alert",
      "people shouting detection camera",
      "AI surveillance SOS alert",
    ],
  },
  {
    slug: "people-demographics-sos",
    title: "CCTV AI: People Count, Gender Count and Age Segregation — SOS Alerts",
    shortTitle: "People count & demographics SOS",
    flow: "CCTV → People Count / Gender Count / Age Segregation → Trigger SOS Alerts",
    summary:
      "Count people by zone, gender and age band, then raise an SOS when occupancy, crowd mix or restricted-area presence crosses the site rule.",
    audience: "Malls, campuses, events, factories, hospitals and facility teams",
    trigger:
      "An SOS alert is raised when headcount, crowd density, or a restricted demographic rule is breached.",
    problem:
      "A manual headcount cannot catch overcrowding or a restricted-area breach in time.",
    solution:
      "CCTV AI counts people and raises an SOS when the site occupancy rule is crossed.",
    imageAlt:
      "Crowd at a crossing with a live people count above the site limit, gender count, age bands and an SOS",
    steps: [
      {
        title: "CCTV watches entrances and floors",
        body: "Cameras at gates, lobbies and busy floors produce a live people count.",
      },
      {
        title: "Count people, gender and age bands",
        body: "Vision AI tallies occupancy and separates gender counts and age segregation for operations reporting.",
      },
      {
        title: "Trigger SOS alerts",
        body: "When a threshold is crossed — overcrowding, after-hours presence, or a restricted zone — SOS alerts go out.",
      },
    ],
    features: [
      {
        title: "People count",
        body: "Live and historical headcount for lobbies, canteens, events and shift gates.",
      },
      {
        title: "Gender count",
        body: "Gender-wise occupancy for staffing, queue and compliance reporting.",
      },
      {
        title: "Age segregation",
        body: "Age-band estimates help sites watch child zones, senior areas and restricted floors.",
      },
      {
        title: "Threshold SOS",
        body: "Over-capacity, unusual crowd mix or restricted-area entry raises an SOS.",
      },
    ],
    faqs: [
      {
        q: "Is age segregation exact?",
        a: "It is an operational estimate by age band, scoped during discovery for lighting, angle and privacy policy.",
      },
      {
        q: "Can counts be emailed to management?",
        a: "Yes. Daily digests and SOS events can be shared with the site management list.",
      },
    ],
    keywords: [
      "CCTV people counting",
      "CCTV gender count",
      "CCTV age segregation",
      "occupancy SOS alert camera",
    ],
  },
  {
    slug: "vehicle-overspeed-sos",
    title: "CCTV AI: Vehicle Count and Overspeed — SOS Alerts",
    shortTitle: "Vehicle overspeed SOS",
    flow: "CCTV → Vehicle Count → Vehicle Overspeed → Trigger SOS Alerts",
    summary:
      "Count vehicles on internal roads and gates, estimate speed, and raise an SOS when a vehicle exceeds the site speed limit.",
    audience: "Factories, campuses, logistics parks, societies and industrial sites",
    trigger:
      "An SOS alert is raised when counted traffic includes a vehicle moving above the configured speed.",
    problem:
      "A speeding vehicle on a site road is usually noticed only after a complaint or a later review.",
    solution:
      "CCTV AI raises an SOS when a vehicle goes above the site speed limit.",
    imageAlt:
      "Car at a site barrier above the speed limit, with an SOS alert",
    steps: [
      {
        title: "CCTV covers the lane",
        body: "Gate and internal-road cameras observe approaching and passing vehicles.",
      },
      {
        title: "Count vehicles",
        body: "Vision AI logs vehicle volume by lane, direction and time window.",
      },
      {
        title: "Detect overspeed and trigger SOS",
        body: "A vehicle above the site limit raises an SOS with camera, time and lane for security follow-up.",
      },
    ],
    features: [
      {
        title: "Vehicle count",
        body: "Inbound and outbound counts for gates, docks and internal roads.",
      },
      {
        title: "Overspeed detection",
        body: "Flags vehicles faster than the campus, plant or society limit.",
      },
      {
        title: "Lane context",
        body: "Events keep camera, direction and timestamp for supervisor review.",
      },
      {
        title: "SOS escalation",
        body: "Repeat or high-speed events notify security and facility leads immediately.",
      },
    ],
    faqs: [
      {
        q: "Do we need special speed cameras?",
        a: "Sites are scoped during discovery. Existing CCTV can be used when angle, distance and frame rate support speed estimation.",
      },
      {
        q: "Can overspeed alerts include the plate?",
        a: "Yes, when the same lane also runs ANPR plate extract.",
      },
    ],
    keywords: [
      "CCTV vehicle overspeed detection",
      "vehicle speed alert camera",
      "campus vehicle overspeed SOS",
      "AI vehicle count CCTV",
    ],
  },
  {
    slug: "anpr-extract-sos",
    title: "CCTV AI: Vehicle Number Plate Extract (ANPR) — SOS Alerts",
    shortTitle: "ANPR plate extract SOS",
    flow: "CCTV → Vehicle Number Plate extract (ANPR) → Trigger SOS Alerts",
    summary:
      "Extract vehicle number plates from CCTV, match them against site lists, and raise SOS alerts for blacklist, unknown or exception plates.",
    audience: "Gates, societies, factories, campuses, parking and security agencies",
    trigger:
      "An SOS alert is raised when a plate is extracted and matches a deny list, unknown vehicle rule, or other gate exception.",
    problem:
      "A paper gate register cannot stop an unknown or blocked vehicle in time.",
    solution:
      "CCTV AI reads the number plate and raises an SOS for a blacklist or exception vehicle.",
    imageAlt:
      "Car at the gate and a CCTV ANPR camera extracting the vehicle number, with an SOS alert",
    steps: [
      {
        title: "CCTV reads the approaching vehicle",
        body: "Gate cameras capture the plate as the vehicle reaches the lane.",
      },
      {
        title: "Extract the number plate",
        body: "ANPR reads the registration characters and stores plate, time and camera.",
      },
      {
        title: "Trigger SOS alerts",
        body: "Blacklist, unmatched or watch-list plates raise an SOS for the security desk.",
      },
    ],
    features: [
      {
        title: "Plate extract",
        body: "Automatic number plate recognition on CCTV at entry and exit lanes.",
      },
      {
        title: "List matching",
        body: "Compare plates with staff, resident, vendor, whitelist and blacklist records.",
      },
      {
        title: "Exception SOS",
        body: "Denied or unknown plates alert supervisors without waiting for a manual register.",
      },
      {
        title: "Audit trail",
        body: "Each extract keeps time, camera and outcome for later review.",
      },
    ],
    faqs: [
      {
        q: "Does this also open a boom barrier?",
        a: "Plate extract and SOS can sit beside SmartPatrol ANPR boom-barrier control when the lane has a barrier relay.",
      },
      {
        q: "What about night reads?",
        a: "Camera angle, IR and lighting are checked during discovery so day and night extracts stay usable.",
      },
    ],
    keywords: [
      "CCTV ANPR SOS alert",
      "vehicle number plate extract camera",
      "ANPR blacklist alert",
      "automatic number plate recognition SOS",
    ],
  },
  {
    slug: "vehicle-count-sos",
    title: "CCTV AI: Vehicle Count — SOS Alerts",
    shortTitle: "Vehicle count SOS",
    flow: "CCTV → Vehicle Count → Trigger SOS Alerts",
    summary:
      "Count vehicles at gates, yards and parking, then raise an SOS when volume, occupancy or after-hours movement crosses the site rule.",
    audience: "Parking operators, factories, campuses, societies and logistics yards",
    trigger:
      "An SOS alert is raised when vehicle count exceeds capacity, drops below an expected check, or shows movement outside allowed hours.",
    problem:
      "Yard and parking volume is hard to track, and after-hours vehicle movement can be missed.",
    solution:
      "CCTV AI keeps the vehicle count and raises an SOS when the site rule is crossed.",
    imageAlt:
      "Packed parking yard over the site limit, and a vehicle with headlights on after hours, with an SOS alert",
    steps: [
      {
        title: "CCTV covers the count line",
        body: "Cameras watch gates, ramps, yards and parking aisles.",
      },
      {
        title: "Count vehicles",
        body: "Vision AI keeps a live count by zone, direction and time.",
      },
      {
        title: "Trigger SOS alerts",
        body: "Capacity breach, unexpected overnight movement or a missed count check raises an SOS.",
      },
    ],
    features: [
      {
        title: "Zone vehicle count",
        body: "Separate counts for entry, exit, yard and parking.",
      },
      {
        title: "Capacity SOS",
        body: "Alert when a lot or lane is full or above the agreed limit.",
      },
      {
        title: "After-hours movement",
        body: "Unexpected vehicle presence outside operating hours raises an SOS.",
      },
      {
        title: "Operations view",
        body: "Supervisors see counts and alert history for staffing and audit.",
      },
    ],
    faqs: [
      {
        q: "Is vehicle count the same as overspeed detection?",
        a: "No. This campaign counts vehicles and alerts on volume or timing rules. Overspeed is a separate campaign.",
      },
      {
        q: "Can counts support daily reports?",
        a: "Yes. Counts and SOS events can be included in management reporting.",
      },
    ],
    keywords: [
      "CCTV vehicle counting",
      "parking vehicle count camera",
      "vehicle occupancy SOS",
      "yard vehicle count alert",
    ],
  },
  {
    slug: "table-cleanliness-sos",
    title: "CCTV AI: Restaurant Table Not Clean — SOS Alerts",
    shortTitle: "Table cleanliness SOS",
    flow: "CCTV → Restaurant Table not Clean → Trigger SOS Alerts",
    summary:
      "Watch dining tables after guests leave and raise an SOS when a table stays uncleared or unclean beyond the service rule.",
    audience: "Restaurants, cafes, hotels, food courts and hospitality operators",
    trigger:
      "An SOS alert is raised when a vacated table remains dirty, uncleared or unreset past the configured time.",
    problem:
      "A table can stay uncleared after guests leave until someone walks the dining floor.",
    solution:
      "CCTV AI raises an SOS when a vacated table stays unclean past the service time.",
    imageAlt:
      "Uncleared restaurant table beside a clean reset table, with an SOS for the floor team",
    steps: [
      {
        title: "CCTV covers the dining floor",
        body: "Cameras observe tables, aisles and service stations.",
      },
      {
        title: "Detect a table that is not clean",
        body: "Vision AI flags uncleared plates, leftover items or a table that was not reset.",
      },
      {
        title: "Trigger SOS alerts",
        body: "Floor supervisors receive an SOS with table zone and time so service can recover quickly.",
      },
    ],
    features: [
      {
        title: "Uncleared table detection",
        body: "Spots tables that still hold used crockery or waste after guests leave.",
      },
      {
        title: "Service timer",
        body: "Raises SOS only after the table stays unclean beyond the restaurant’s turnaround rule.",
      },
      {
        title: "Zone context",
        body: "Alerts name the dining zone so the nearest waiter or supervisor can act.",
      },
      {
        title: "Hospitality proof",
        body: "Event history supports shift review and service standards.",
      },
    ],
    faqs: [
      {
        q: "Will every used table raise an alert immediately?",
        a: "No. The SOS waits for the configured clean-up window so normal dining is not treated as an incident.",
      },
      {
        q: "Can this run with existing restaurant cameras?",
        a: "Yes, when coverage and lighting of the dining floor are suitable. CloudGen scopes this during discovery.",
      },
    ],
    keywords: [
      "restaurant table cleanliness AI",
      "CCTV table not clean alert",
      "hospitality table monitoring camera",
      "restaurant service SOS alert",
    ],
  },
  {
    slug: "waiter-response-sos",
    title: "CCTV AI: Guest Waiting and Waiter Not Arrived — SOS Alerts",
    shortTitle: "Waiter response SOS",
    flow: "CCTV → Customer sitting for a long time at a table, waiter not arrived → Trigger SOS Alerts",
    summary:
      "Detect guests who have been seated for a long time without waiter attendance, then raise an SOS so service reaches the table.",
    audience: "Restaurants, hotels, cafes, banquet floors and hospitality groups",
    trigger:
      "An SOS alert is raised when a guest remains seated past the service SLA and no waiter attendance is observed.",
    problem:
      "A seated guest can wait too long before anyone notices that the waiter has not arrived.",
    solution:
      "CCTV AI raises an SOS when the guest is still waiting and no waiter has attended the table.",
    imageAlt:
      "Guests seated with menus and waiting, with no waiter at the table and an SOS to send a waiter",
    steps: [
      {
        title: "CCTV watches seated guests",
        body: "Dining-floor cameras track occupied tables and dwell time.",
      },
      {
        title: "Measure waiting without service",
        body: "Vision AI notes a customer sitting for a long time when waiter presence at that table is missing.",
      },
      {
        title: "Trigger SOS alerts",
        body: "Floor leads receive an SOS with table zone and wait time so a waiter can be sent.",
      },
    ],
    features: [
      {
        title: "Long-stay guest detection",
        body: "Flags tables where guests have waited beyond the service target.",
      },
      {
        title: "Waiter arrival check",
        body: "Looks for staff attendance at the table before raising the alert.",
      },
      {
        title: "Service recovery SOS",
        body: "Notifies the floor supervisor with zone and duration.",
      },
      {
        title: "Peak-hour coverage",
        body: "Helps busy services catch missed tables without relying only on guest complaints.",
      },
    ],
    faqs: [
      {
        q: "Does a long meal always raise an SOS?",
        a: "No. The rule looks for waiting without waiter attendance, not every long sitting.",
      },
      {
        q: "Can alerts be limited to peak hours?",
        a: "Yes. Service windows and SLA minutes are set per restaurant during setup.",
      },
    ],
    keywords: [
      "restaurant waiter response AI",
      "guest waiting detection camera",
      "CCTV waiter not arrived alert",
      "hospitality service delay SOS",
    ],
  },
];

export function getCctvAiCampaign(slug: string) {
  return CCTV_AI_CAMPAIGNS.find((c) => c.slug === slug);
}

export function cctvAiCampaignPath(slug: string) {
  return `/campaigns/cctv-ai/${slug}`;
}

export function cctvAiVideoPath(slug: string) {
  return `/campaigns/${slug}-campaign.mp4`;
}

export function cctvAiPosterPath(slug: string) {
  return `/campaigns/${slug}-campaign-poster.jpg`;
}

const CCTV_AI_IMAGE_FILES: Record<string, string> = {
  "people-incident-sos": "people-incident-humans.jpg",
  "people-demographics-sos": "people-count-crowd.jpg",
  "vehicle-overspeed-sos": "vehicle-overspeed-car.jpg",
  "anpr-extract-sos": "anpr-cctv-plate.jpg",
  "vehicle-count-sos": "vehicle-count-yard.jpg",
  "table-cleanliness-sos": "table-uncleared-sos.jpg",
  "waiter-response-sos": "waiter-waiting-sos.jpg",
};

export function cctvAiImagePath(slug: string) {
  return `/cctv-ai/${CCTV_AI_IMAGE_FILES[slug] ?? `${slug}.jpg`}`;
}

export const CCTV_AI_VIDEO_DURATION: Record<string, string> = {
  "people-incident-sos": "PT48S",
  "people-demographics-sos": "PT43S",
  "vehicle-overspeed-sos": "PT40S",
  "anpr-extract-sos": "PT39S",
  "vehicle-count-sos": "PT39S",
  "table-cleanliness-sos": "PT41S",
  "waiter-response-sos": "PT40S",
};

export function cctvAiCountryPath(slug: string, countrySlug: string) {
  return `/campaigns/cctv-ai/${slug}/${countrySlug}`;
}

export function cctvAiCampaignTitle(campaign: CctvAiCampaign, country?: SeoCountry) {
  if (!country) return campaign.title;
  return `${campaign.shortTitle} for ${country.name} | CCTV AI Surveillance`;
}

export function cctvAiCampaignDescription(
  campaign: CctvAiCampaign,
  country?: SeoCountry,
) {
  if (!country) {
    return `${campaign.flow}. ${campaign.summary} Available for sites across India, APAC, EMEA and the US.`;
  }
  const hubs = country.hubs.slice(0, 3).join(", ");
  return `${campaign.flow} for ${country.name}. ${campaign.summary} Scoped for ${hubs} and ${regionLabel(country.region)} deployments by ${site.company}.`;
}

export function cctvAiCampaignKeywords(
  campaign: CctvAiCampaign,
  country?: SeoCountry,
) {
  const base = [
    ...campaign.keywords,
    "CCTV AI surveillance",
    "CCTV SOS alerts",
    `${site.product} Vision AI`,
  ];
  if (!country) {
    return [
      ...base,
      ...SEO_COUNTRIES.slice(0, 12).map(
        (c) => `${campaign.shortTitle} ${c.shortName}`,
      ),
    ];
  }
  return [
    ...base,
    `${campaign.shortTitle} ${country.shortName}`,
    `CCTV AI surveillance ${country.shortName}`,
    `CCTV SOS alerts ${country.name}`,
    ...country.hubs.slice(0, 3).map((hub) => `CCTV AI surveillance ${hub}`),
  ];
}

export function cctvAiCountryParams() {
  return CCTV_AI_CAMPAIGNS.flatMap((campaign) =>
    SEO_COUNTRIES.map((country) => ({
      slug: campaign.slug,
      country: country.slug,
    })),
  );
}

export function resolveCctvAiCountry(countrySlug: string) {
  return getSeoCountry(countrySlug);
}

import { site } from "@/lib/site";

export type SeoSection = {
  heading: string;
  body: string[];
};

export type ProductPillar = {
  slug: string;
  title: string;
  h1: string;
  description: string;
  keywords: string[];
  packageHref: string;
  highlights: string[];
  sections: SeoSection[];
  faqs: { q: string; a: string }[];
};

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  readingMinutes: number;
  keywords: string[];
  relatedSlugs: string[];
  sections: SeoSection[];
  image?: { src: string; alt: string };
  editorial?: {
    solutionId: string;
    countrySlug: string;
    format: string;
    takeaways: string[];
    faqs: { q: string; a: string }[];
  };
};

export const PRODUCT_PILLARS: ProductPillar[] = [
  {
    slug: "face-biometric-attendance",
    title: "Face Biometric Attendance Software India",
    h1: "Face biometric attendance software for sites & security teams",
    description:
      "SmartPatrol face biometric attendance with geofence checks, liveness detection and mobile punch — built for Indian workforce and guard operations.",
    keywords: [
      "face biometric attendance software",
      "face biometric attendance software India",
      "geofence attendance app India",
      "guard attendance system",
      "face recognition attendance app",
      "security guard attendance app",
      "face biometric attendance software Australia",
      "face biometric attendance software UAE",
      "face recognition attendance software USA",
      "CCTV face biometric attendance",
    ],
    packageHref: "/pricing",
    highlights: [
      "Liveness-aware face punch on Android",
      "Geofence controls for on-site attendance",
      "Ticket Complaints Tracking included",
    ],
    sections: [
      {
        heading: "Why sites switch from registers to face attendance",
        body: [
          "Paper registers and buddy punching waste supervisor time and create disputes. Face biometric attendance captures who punched, when, and whether they were inside the approved geofence.",
          "SmartPatrol Attendance is sold as a focused package for teams that only need workforce punch — or bundled with QR patrol in Workforce Duo and Site Ops Suite.",
        ],
      },
      {
        heading: "Built for Indian security and facility operations",
        body: [
          "Use it for factories, campuses, societies, hospitals and multi-site agencies. Supervisors get clearer attendance trails; finance gets cleaner payroll inputs.",
          "Start from ₹2,500/mo for the base Attendance band (25 users), then scale users with pro-rata pricing on the published INR rate card up to 100.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does face attendance work offline?",
        a: "The Guards Android app is designed for field use with site connectivity patterns typical of Indian deployments. Ask us about your site network during a demo.",
      },
      {
        q: "Can we limit punches to a location?",
        a: "Yes — geofence attendance helps ensure punches happen at the approved site boundary.",
      },
    ],
  },
  {
    slug: "qr-checkpoint-guard-tour",
    title: "QR Checkpoint Guard Tour System India",
    h1: "QR checkpoint guard tour system with time & location proof",
    description:
      "Digitize guard tours with QR checkpoint scanning, route proof and supervisor visibility — SmartPatrol Checkpoint for security agencies across India.",
    keywords: [
      "guard tour system India",
      "QR checkpoint patrol software",
      "security guard patrolling app",
      "QR code checkpoint scanning system",
      "digital guard tour system",
      "patrol management software India",
      "guard tour system Malaysia",
      "guard tour system UAE",
      "best guard tour app USA",
      "QR checkpoint patrol software USA",
    ],
    packageHref: "/pricing",
    highlights: [
      "QR scan proof at every checkpoint",
      "Time and location trail for audits",
      "Pairs with attendance in Workforce Duo",
    ],
    sections: [
      {
        heading: "Replace clipboard patrol logs",
        body: [
          "Traditional guard tour books are easy to fake and hard to audit. QR checkpoint scanning creates a digital trail of completed rounds with timestamps.",
          "SmartPatrol Checkpoint is ideal for sites that need patrol proof without buying the full stack — or combine Face + QR in Workforce Duo.",
        ],
      },
      {
        heading: "Supervisor visibility without radio chase",
        body: [
          "Operations leads can see whether checkpoints were hit on schedule and follow up on missed scans instead of guessing from paper notes.",
          "Ticket Complaints Tracking is included on every Smart Patrol package so site issues can be logged alongside patrol work.",
        ],
      },
    ],
    faqs: [
      {
        q: "How many checkpoints can we start with?",
        a: "Smart Patrol Checkpoint starts with a base QR code band and scales with pro-rata pricing when you need more codes.",
      },
      {
        q: "Is this only for security agencies?",
        a: "No — factories, hospitals, campuses and residential communities also use QR patrol for proof of presence.",
      },
    ],
  },
  {
    slug: "visitor-management-system",
    title: "Visitor Management System for Sites & Societies",
    h1: "Visitor management system for gates, societies and campuses",
    description:
      "Digital visitor check-in, passes and host workflows with SmartPatrol QR Visitor Pass (Mobile App) — per-site licensing for Indian residential and commercial gates.",
    keywords: [
      "visitor management system India",
      "visitor management for society",
      "digital visitor pass software",
      "apartment visitor management system",
      "society gate visitor system",
      "visitor management system for residential society",
      "visitor management system Singapore",
      "visitor management system UAE",
      "visitor management system USA",
      "QR visitor pass management",
    ],
    packageHref: "/pricing",
    highlights: [
      "Digital visitor passes at the gate",
      "Per-site licensing for multi-property teams",
      "Combine with Vehicle in Gate Duo",
    ],
    sections: [
      {
        heading: "Faster gate check-in, clearer records",
        body: [
          "Visitor registers get messy during peak hours. A digital visitor management system shortens check-in and keeps a searchable history for security reviews.",
          "SmartPatrol QR Visitor Pass (Mobile App) is priced per site so agencies and facility managers can roll out property by property.",
        ],
      },
      {
        heading: "Pair visitor + vehicle at the same gate",
        body: [
          "If the same boom barrier handles guests and cars, Gate Duo combines Visitor passes with Vehicle ANPR (CCTV or mobile), check-in / check-out, overstay and blacklist / whitelist SOS — at a bundle rate versus buying both alone.",
          "Every package still includes Ticket Complaints Tracking for resident or tenant issue workflows.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can we deploy one society first?",
        a: "Yes — Visitor is licensed per site, so you can start with a single property and expand later.",
      },
      {
        q: "Do visitors need an app?",
        a: "Gate workflows are designed for staff-led check-in. We can walk through the exact visitor journey in a live demo.",
      },
    ],
  },
  {
    slug: "vehicle-management-system",
    title: "Vehicle ANPR & Boom Barrier Gate Software",
    h1: "Smart Patrol ANPR Vehicle (CCTV/Mobile App) — ANPR gates, boom barriers and SOS alerts",
    description:
      "SmartPatrol ANPR Vehicle (CCTV/Mobile App) reads number plates by CCTV or mobile ANPR, opens and closes boom barriers via relay, logs check-in / check-out and overstay, and sends SOS alerts for blacklisted and whitelisted vehicles.",
    keywords: [
      "vehicle management system",
      "vehicle entry exit software",
      "ANPR boom barrier India",
      "gate vehicle tracking India",
      "vehicle entry exit management system",
      "factory gate vehicle management",
      "vehicle blacklist whitelist alert",
      "ANPR check in check out overstay",
      "ANPR boom barrier Malaysia",
      "ANPR software Europe",
      "ANPR boom barrier USA",
      "CCTV ANPR auto gate open close",
    ],
    packageHref: "/pricing",
    highlights: [
      "CCTV ANPR → relay & boom barrier auto open / close",
      "Mobile ANPR → relay & boom barrier auto open / close",
      "Mobile ANPR check-in / check-out and overstay alerts",
      "SOS for blacklisted and whitelisted vehicles",
    ],
    sections: [
      {
        heading: "How Smart Patrol ANPR Vehicle (CCTV/Mobile App) works (simple)",
        body: [
          "A vehicle arrives at your gate. The system reads the number plate (ANPR), decides if it is allowed, then either opens the boom barrier or alerts security — and keeps a clear digital log.",
          "You can run this with fixed CCTV cameras, with the Guards mobile app, or both. Blacklist and whitelist SOS alerts apply in every mode.",
        ],
      },
      {
        heading: "1) CCTV ANPR + boom barrier (hands-free gate)",
        body: [
          "Gate cameras capture the plate as the vehicle approaches. Automatic Number Plate Recognition (ANPR) matches the plate against your rules.",
          "When the plate is allowed, SmartPatrol triggers a relay that opens the boom barrier — and can close it after the vehicle passes. No manual register. No waiting for a phone punch when the lane is camera-ready.",
        ],
      },
      {
        heading: "2) Mobile ANPR + boom barrier (app at the gate)",
        body: [
          "Where a fixed camera is not ideal, the guard uses the Guards mobile app to capture the plate (ANPR on phone).",
          "The same relay / boom barrier integration can auto open and close the gate after a successful read and rule check — useful for secondary gates, temporary lanes and sites that start with mobile first.",
        ],
      },
      {
        heading: "3) Mobile ANPR check-in, check-out and overstay",
        body: [
          "Capture the plate on entry (check-in) and again on exit (check-out). Supervisors see who is still inside and for how long.",
          "Overstay rules flag vehicles that stay beyond the allowed time — ideal for visitor parking, vendor docks and society basements — so security can follow up before the lot fills or a car is forgotten inside.",
        ],
      },
      {
        heading: "SOS alerts for blacklisted and whitelisted vehicles",
        body: [
          "Blacklist: known risk plates (stolen, banned contractors, denied visitors) trigger an immediate SOS to the control room / supervisors — and the boom can stay closed.",
          "Whitelist: resident, staff or approved fleet plates can get priority open plus a confirmation SOS so the desk knows a trusted vehicle just entered. The same blacklist / whitelist SOS works for CCTV ANPR gates, mobile ANPR gates, and check-in / check-out lanes.",
        ],
      },
      {
        heading: "One gate desk for cars and people",
        body: [
          "Pair Smart Patrol ANPR Vehicle (CCTV/Mobile App) with Visitor in Gate Duo when the same boom handles guests and cars. Add Site Ops Suite when you also need face attendance and QR patrol on the same site.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is ANPR in Smart Patrol ANPR Vehicle (CCTV/Mobile App)?",
        a: "ANPR means Automatic Number Plate Recognition — reading the vehicle number from a CCTV camera or the Guards mobile app so the gate can log, alert, or open automatically.",
      },
      {
        q: "Can it open and close our boom barrier?",
        a: "Yes. After a successful plate read and rule check, SmartPatrol can drive a relay to open the boom barrier and close it after passage. Hardware make/model is scoped during site survey.",
      },
      {
        q: "Do we need CCTV, or is the mobile app enough?",
        a: "Either works. Use CCTV ANPR for busy main lanes; use mobile ANPR for secondary gates or when you want check-in / check-out and overstay without a fixed camera. Many sites run both.",
      },
      {
        q: "What are blacklist and whitelist SOS alerts?",
        a: "Blacklist SOS warns security about denied or risky plates (and can block the boom). Whitelist SOS confirms trusted plates (residents, staff fleet) so the desk stays informed. Both work across CCTV and mobile ANPR modes.",
      },
      {
        q: "Can vehicle and visitor share one package?",
        a: "Yes — Gate Duo is the discounted Visitor + Vehicle bundle for one gate desk.",
      },
    ],
  },
  {
    slug: "vision-ai-cctv",
    title: "CCTV Attendance System & ANPR Software India | Vision AI",
    h1: "CCTV attendance system, people counting, ANPR and ID OCR for Indian sites",
    description:
      "SmartPatrol Vision AI is a CCTV attendance system and ANPR software for India — people counting, automatic number plate recognition and ID card OCR on cameras you already run.",
    keywords: [
      "CCTV attendance system",
      "ANPR software India",
      "CCTV people counting",
      "ID card OCR",
      "automatic number plate recognition India",
      "CCTV AI attendance",
      "vision AI security cameras India",
      "CCTV AI surveillance",
      "CCTV SOS alerts",
      "CCTV fight detection",
      "CCTV fall detection",
    ],
    packageHref: "/contact",
    highlights: [
      "CCTV AI attendance at fixed gates",
      "CCTV people counting for footfall",
      "ANPR software India — plate reads at entry",
      "ID card OCR for faster gate documents",
      "CCTV AI surveillance SOS for people, vehicles and hospitality floors",
    ],
    sections: [
      {
        heading: "CCTV attendance system on cameras you already own",
        body: [
          "A CCTV attendance system works best at well-lit choke points — main gates, turnstiles and shift change lanes — where every person passes a fixed camera. SmartPatrol Vision AI marks presence from video so supervisors get CCTV AI attendance without a phone punch at that lane.",
          "We scope lighting, camera angle, headcount volume and privacy policy before go-live. Quote-only engagements keep accuracy expectations honest for Indian factories, campuses and societies.",
        ],
      },
      {
        heading: "CCTV people counting and ID card OCR",
        body: [
          "CCTV people counting helps operations teams see peak load at lobbies, canteens and event zones — useful for staffing and compliance reports.",
          "ID card OCR speeds visitor and contractor onboarding: capture name, ID number and related fields from a document image instead of retyping at the desk. Pair with our visitor workflows when you need both camera automation and mobile gate apps.",
        ],
      },
      {
        heading: "ANPR software India — plates, boom barriers and SOS",
        body: [
          "CCTV ANPR reads number plates at the lane, then Smart Patrol ANPR Vehicle (CCTV/Mobile App) can trigger a relay to open and close the boom barrier for allowed vehicles — while blacklist / whitelist SOS alerts reach supervisors instantly.",
          "Pair Vision AI cameras with the Guards mobile app when you also need phone ANPR check-in / check-out and overstay on secondary gates. We design camera angle, lighting and relay wiring during discovery so day and night reads stay reliable.",
        ],
      },
      {
        heading: "Where Vision AI fits beside mobile Smart Patrol",
        body: [
          "Keep the Guards app for field patrol, QR checkpoints and geofence face attendance; add vision AI security cameras India where fixed CCTV can automate gates. CloudGen scopes the mix for Madurai and pan-India sites so you do not buy cameras you do not need.",
        ],
      },
    ],
    faqs: [
      {
        q: "How does a CCTV attendance system work with existing cameras?",
        a: "We connect to cameras that already cover a choke point, validate lighting and framing, then run CCTV AI attendance models that log presence events for supervisors. Poor angles or night glare are fixed in the scope before production use.",
      },
      {
        q: "What is included in ANPR software India with SmartPatrol Vision AI?",
        a: "CCTV plate reads at configured lanes, timestamps, blacklist / whitelist SOS, and optional relay / boom barrier open-close with Smart Patrol ANPR Vehicle (CCTV/Mobile App). Camera count, IR/night needs and barrier hardware are quoted per site.",
      },
      {
        q: "Can we start with only CCTV people counting or ID card OCR?",
        a: "Yes. Many sites pilot one Vision AI outcome — people counting, ID card OCR, ANPR or attendance — then expand once the first camera set is stable.",
      },
      {
        q: "Is Vision AI available as a fixed monthly SKU?",
        a: "It is quote-only because camera sets and accuracy requirements vary. Contact us for a scoped proposal for your site.",
      },
    ],
  },
];

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-qr-checkpoint-patrol-works",
    title: "How QR checkpoint guard patrol works",
    description:
      "A practical guide to QR checkpoint patrolling — what guards scan, what supervisors see, and how SmartPatrol Checkpoint proves rounds in India.",
    date: "2026-03-01",
    readingMinutes: 6,
    keywords: ["QR checkpoint patrol", "guard tour system"],
    relatedSlugs: ["qr-checkpoint-guard-tour"],
    sections: [
      {
        heading: "The problem with paper patrol books",
        body: [
          "Clipboard logs are slow to check and easy to fill in after the fact. Supervisors only discover missed rounds when an incident already happened.",
          "QR checkpoint patrol turns each stop into a scan event with time and location context, so missed points show up as operational gaps — not surprises.",
        ],
      },
      {
        heading: "What a good checkpoint route looks like",
        body: [
          "Place codes at doors, stairwells, perimeter corners and high-risk rooms. Keep spacing realistic for the shift length so guards can complete rounds without rushing.",
          "Start with a base code band on Smart Patrol Checkpoint, then add codes as the site matures.",
        ],
      },
      {
        heading: "How SmartPatrol helps",
        body: [
          "Guards scan with the Android app; supervisors review completion trails. Pair with face attendance in Workforce Duo when you also need punch discipline.",
        ],
      },
    ],
  },
  {
    slug: "visitor-management-for-apartments-india",
    title: "Visitor management for apartments and societies in India",
    description:
      "How residential societies digitize gate visitor logs, reduce peak-hour queues and keep cleaner security records with a visitor management system.",
    date: "2026-03-05",
    readingMinutes: 5,
    keywords: ["visitor management for society", "apartment visitor system"],
    relatedSlugs: ["visitor-management-system"],
    sections: [
      {
        heading: "Why societies outgrow paper registers",
        body: [
          "Evening peaks create long queues and incomplete entries. When something goes wrong, finding a name in a notebook is painful.",
          "Digital visitor management keeps gate staff on a consistent checklist and stores records you can actually search later.",
        ],
      },
      {
        heading: "Roll out one property at a time",
        body: [
          "SmartPatrol QR Visitor Pass (Mobile App) is licensed per site, which fits RWAs and facility teams that want to prove value on one tower or campus before expanding.",
          "If parking is equally messy, Gate Duo adds vehicle ANPR, boom barrier and SOS on the same commercial path.",
        ],
      },
    ],
  },
  {
    slug: "face-biometric-attendance-for-security-guards",
    title: "Face biometric attendance for security guards",
    description:
      "Why security agencies adopt face biometric attendance with geofencing — and how it reduces buddy punching on multi-site contracts.",
    date: "2026-03-10",
    readingMinutes: 5,
    keywords: ["face biometric attendance", "guard attendance app"],
    relatedSlugs: ["face-biometric-attendance"],
    sections: [
      {
        heading: "Buddy punching drains agency margins",
        body: [
          "When one guard punches for another, clients get billed for coverage that never happened. Face attendance with liveness checks makes that harder.",
          "Geofencing further ties punches to the contracted site instead of a nearby tea stall.",
        ],
      },
      {
        heading: "Attendance + patrol is the common stack",
        body: [
          "Many agencies buy Smart Patrol Attendance first, then add QR Checkpoint. Workforce Duo discounts that Face + QR combination versus buying both alone.",
        ],
      },
    ],
  },
  {
    slug: "vehicle-entry-exit-software-for-sites",
    title: "Vehicle ANPR, boom barriers and SOS alerts for site gates",
    description:
      "How Smart Patrol ANPR Vehicle (CCTV/Mobile App) uses CCTV or mobile ANPR to open boom barriers, log check-in / check-out and overstay, and send blacklist / whitelist SOS at factory and campus gates.",
    date: "2026-03-15",
    readingMinutes: 6,
    keywords: [
      "vehicle entry exit software",
      "ANPR boom barrier",
      "vehicle blacklist whitelist",
      "gate vehicle log",
    ],
    relatedSlugs: ["vehicle-management-system", "vision-ai-cctv"],
    sections: [
      {
        heading: "Three clear ways to run the gate",
        body: [
          "CCTV ANPR: fixed cameras read the plate and can auto open / close the boom via relay — best for busy main lanes.",
          "Mobile ANPR + barrier: guards capture the plate on the Guards app and the same relay can open / close the boom — ideal for secondary or temporary gates.",
          "Mobile check-in / check-out: capture entry and exit plates, then alert on overstay so parking and docks stay under control.",
        ],
      },
      {
        heading: "Blacklist and whitelist SOS on every mode",
        body: [
          "Blacklisted plates raise an SOS and can keep the barrier closed. Whitelisted resident or staff fleet plates can open faster with a confirmation alert to the desk.",
          "Use the same lists across CCTV lanes and mobile lanes so one policy protects the whole site.",
        ],
      },
      {
        heading: "Visitor cars vs fleet vehicles",
        body: [
          "Tag guest cars, vendor trucks and standing fleet differently. Clean categories make monthly security reports useful for management — and make overstay rules fair.",
        ],
      },
    ],
  },
  {
    slug: "cctv-attendance-vs-mobile-face-attendance",
    title: "CCTV attendance vs mobile face attendance",
    description:
      "Compare CCTV-based attendance and mobile face biometric punch — when to use Vision AI cameras versus the Guards app on site.",
    date: "2026-03-20",
    readingMinutes: 6,
    keywords: ["CCTV attendance", "face biometric attendance comparison"],
    relatedSlugs: ["vision-ai-cctv", "face-biometric-attendance"],
    sections: [
      {
        heading: "Mobile face punch fits distributed posts",
        body: [
          "Guards moving across a campus often need phone-based punch with geofence rules. That is the SmartPatrol Attendance model.",
        ],
      },
      {
        heading: "CCTV attendance fits fixed choke points",
        body: [
          "If everyone passes a well-lit camera gate, Vision AI can automate attendance without a phone interaction. Lighting, camera angle and privacy policy matter.",
        ],
      },
      {
        heading: "Many sites use both",
        body: [
          "Use mobile modules for patrol and field staff; use Vision AI where cameras already cover entry lanes. CloudGen scopes the mix during discovery.",
        ],
      },
    ],
  },
  {
    slug: "guard-tour-compliance-checklist-india",
    title: "Guard tour compliance checklist for Indian sites",
    description:
      "A practical compliance-minded checklist for guard tours in India — checkpoints, escalation, evidence retention and supervisor review cadence.",
    date: "2026-03-25",
    readingMinutes: 7,
    keywords: ["guard tour compliance", "security patrol checklist India"],
    relatedSlugs: ["qr-checkpoint-guard-tour"],
    sections: [
      {
        heading: "Define the round before you buy software",
        body: [
          "List high-risk zones, required visit frequency and who escalates a miss. Software only helps if the operating procedure is clear.",
        ],
      },
      {
        heading: "Evidence you should be able to produce",
        body: [
          "Timestamped checkpoint completion, missed-scan follow-up notes and complaint tickets for site issues. SmartPatrol Checkpoint plus included Ticket Complaints Tracking covers that loop.",
        ],
      },
      {
        heading: "Review weekly, not only after incidents",
        body: [
          "A short weekly review of missed checkpoints catches process drift early — before a client audit or insurance discussion.",
        ],
      },
    ],
  },
  {
    slug: "smart-patrol-packages-explained",
    title: "SmartPatrol packages explained: modules, duos and Site Ops",
    description:
      "Plain-English guide to Smart Patrol Attendance, Checkpoint, Visitor, Vehicle, Duo bundles and Site Ops Suite — plus what is quote-only.",
    date: "2026-04-01",
    readingMinutes: 6,
    keywords: ["SmartPatrol pricing", "Smart Patrol packages"],
    relatedSlugs: [
      "face-biometric-attendance",
      "qr-checkpoint-guard-tour",
      "visitor-management-system",
    ],
    sections: [
      {
        heading: "Buy only what the site needs",
        body: [
          "Single modules cover Attendance, Checkpoint, Visitor or Vehicle. Duos discount common pairs. Site Ops Suite stacks Face + QR + Visitor + Vehicle.",
        ],
      },
      {
        heading: "Included on every package",
        body: [
          "Ticket Complaints Tracking / Availability Command Centre is included across paid Smart Patrol packages so issue workflows are not a separate upsell.",
        ],
      },
      {
        heading: "Quote-only specialties",
        body: [
          "Vision AI, Industry Suite and Custom Build are scoped per engagement because camera counts and vertical workflows vary.",
        ],
      },
    ],
  },
  {
    slug: "security-operations-software-madurai",
    title: "Security operations software from Madurai, India",
    description:
      "How CloudGen Technologies in Madurai builds SmartPatrol for guard tour, attendance, visitor and vehicle ANPR / boom-barrier operations across Tamil Nadu and India.",
    date: "2026-04-05",
    readingMinutes: 4,
    keywords: [
      "security software Madurai",
      "guard management Tamil Nadu",
      "CloudGen Technologies",
    ],
    relatedSlugs: ["qr-checkpoint-guard-tour", "face-biometric-attendance"],
    sections: [
      {
        heading: "Local builders, India-wide deployments",
        body: [
          `${site.company} is based in Madurai and ships SmartPatrol / Guards for workforce and security operations teams across India.`,
          "Buyers get published INR package prices, Razorpay checkout in INR, and hands-on demos — not a generic overseas template.",
        ],
      },
      {
        heading: "Talk to us about your site type",
        body: [
          "Factories, hospitals, societies and multi-site agencies each need a different module mix. Start with a demo or WhatsApp conversation and we will map the stack.",
        ],
      },
    ],
  },
  {
    slug: "best-guard-tour-app-india",
    title: "Best guard tour app in India: what to look for in 2026",
    description:
      "How to choose the best guard tour and QR checkpoint patrol software in India — features security agencies actually need, pricing signals, and how SmartPatrol compares.",
    date: "2026-11-28",
    readingMinutes: 7,
    keywords: [
      "best guard tour app India",
      "guard tour system India",
      "QR checkpoint patrol software",
      "security guard management software India",
      "patrol management software India",
    ],
    relatedSlugs: [
      "qr-checkpoint-guard-tour",
      "face-biometric-attendance",
      "visitor-management-system",
    ],
    sections: [
      {
        heading: "What “best” means for a guard tour app",
        body: [
          "The best guard tour app in India is not the one with the longest feature list. It is the system your guards will actually use on night shifts — with clear checkpoint proof, low training time, and reports clients trust.",
          "Prioritise QR or NFC checkpoint scans with timestamps, GPS/geofence context, offline-tolerant mobile use, and a supervisor view that shows missed rounds without exporting spreadsheets.",
        ],
      },
      {
        heading: "Must-have features for Indian security agencies",
        body: [
          "QR checkpoint guard tour with route history and exception alerts.",
          "Face biometric or geofence attendance so proxy punching is harder.",
          "Ticket / incident logging so complaints do not die in WhatsApp chats.",
          "Visitor and vehicle ANPR / boom-barrier modules when the same site also runs a gate.",
          "Commercial packaging in INR-friendly checkout with clear monthly and annual options.",
        ],
      },
      {
        heading: "How SmartPatrol fits",
        body: [
          `${site.product} by ${site.company} combines guard tour checkpoints, attendance, visitor management and vehicle ANPR with boom-barrier control and SOS lists — with Ticket Complaints Tracking included on packages.`,
          "Agencies can start with Checkpoint alone from ₹2,500/month (25 codes), then add Attendance or Gate modules as sites grow. Book a demo to map your posts, or compare packages on Pricing.",
        ],
      },
      {
        heading: "Quick evaluation checklist",
        body: [
          "Can a new guard complete a round with under 15 minutes of training?",
          "Can a client see yesterday’s missed checkpoints without calling you?",
          "Does the vendor support India deployments and local onboarding?",
          "Is pricing clear for one site vs multi-site agencies?",
        ],
      },
    ],
  },
  {
    slug: "security-guard-management-software-india",
    title: "Security guard management software in India: a practical buyer guide",
    description:
      "A practical guide to security guard management software in India — attendance, patrols, visitors, vehicle ANPR gates and what CloudGen SmartPatrol covers for agencies and facilities.",
    date: "2026-11-28",
    readingMinutes: 6,
    keywords: [
      "security guard management software India",
      "workforce security app India",
      "facility security software India",
      "security operations software India",
      "patrol management system for security agencies",
    ],
    relatedSlugs: [
      "qr-checkpoint-guard-tour",
      "visitor-management-system",
      "vehicle-management-system",
    ],
    sections: [
      {
        heading: "Guard management is more than attendance",
        body: [
          "Security guard management software in India should cover the full shift: who reported for duty, which checkpoints were hit, which visitors entered, and which vehicles crossed the gate.",
          "Paper registers and disconnected apps create gaps that clients notice during audits. A single operations platform reduces that risk.",
        ],
      },
      {
        heading: "Core modules buyers compare",
        body: [
          "Workforce: face biometric attendance and geofencing.",
          "Patrol: QR checkpoint guard tour with live exceptions.",
          "Gate: visitor passes plus vehicle ANPR, boom barrier open/close, overstay and blacklist/whitelist SOS.",
          "Operations: tickets so incidents have owners and timelines.",
        ],
      },
      {
        heading: "Why teams evaluate SmartPatrol",
        body: [
          `${site.company} builds SmartPatrol for Indian security and facility teams, with deployments beyond Tamil Nadu and reference customers in manufacturing, agencies and international sites.`,
          "Start from Product pages for each module, then use Pricing or a live demo to match package size to your headcount and site count.",
        ],
      },
    ],
  },
  // --- Daily regional SEO guides (APAC / EMEA / US) ---
  {
    slug: "guard-tour-system-malaysia-singapore",
    title: "Guard tour system for Malaysia & Singapore sites",
    description:
      "How security agencies and FM teams in Malaysia and Singapore digitize QR checkpoint patrols with SmartPatrol — proof of rounds, missed-scan alerts and multi-site reporting.",
    date: "2026-12-05",
    readingMinutes: 7,
    keywords: [
      "guard tour system Malaysia",
      "guard tour system Singapore",
      "QR checkpoint patrol software Malaysia",
      "security guard patrolling app Singapore",
      "patrol management software APAC",
      "digital guard tour system Malaysia",
    ],
    relatedSlugs: ["qr-checkpoint-guard-tour", "face-biometric-attendance"],
    sections: [
      {
        heading: "Why APAC buyers search for digital guard tours",
        body: [
          "Security and facility teams across Kuala Lumpur, Penang, Johor, Singapore CBD and industrial estates still rely on paper patrol books. Clients and auditors now expect timestamped checkpoint proof — not a signed clipboard at shift end.",
          "A mobile QR checkpoint guard tour system turns each door, stairwell, loading bay and perimeter corner into a scan event with time and location context, so missed rounds surface the same night.",
        ],
      },
      {
        heading: "What Malaysian and Singaporean sites need",
        body: [
          "Multi-site agencies need one playbook across condominiums, factories and commercial towers — with role-based access for supervisors in each country.",
          "Offline-tolerant Android use, clear exception alerts, and client-ready daily reports matter more than feature bloat. Ticket Complaints Tracking should sit beside patrol so incidents do not die in chat apps.",
        ],
      },
      {
        heading: "How SmartPatrol Checkpoint fits APAC operations",
        body: [
          `${site.product} Checkpoint by ${site.company} gives QR scan proof, route history and supervisor visibility. Pair with Face Attendance in Workforce Duo when you also need geofence punch discipline.`,
          "Malaysia and Singapore package prices are published monthly and annually in MYR and SGD, with the last 2 months free on annual billing. Start with Checkpoint alone, then add Attendance or Gate modules as sites grow.",
        ],
      },
      {
        heading: "Quick rollout checklist for APAC",
        body: [
          "Map high-risk zones and required visit frequency per site before placing codes.",
          "Train one pilot building in under a week; expand once missed-scan reviews are weekly habit.",
          "Share automated reports with property managers or end clients — not only internal SOC staff.",
        ],
      },
    ],
  },
  {
    slug: "face-biometric-attendance-software-australia",
    title: "Face biometric attendance software for Australian sites",
    description:
      "Geofence face biometric attendance for security and workforce teams in Australia — cut buddy punching, prove on-site presence and feed cleaner payroll inputs.",
    date: "2026-12-05",
    readingMinutes: 6,
    keywords: [
      "face biometric attendance software Australia",
      "face recognition attendance app Australia",
      "geofence attendance app Australia",
      "security guard attendance system Australia",
      "mobile face attendance Australia",
      "workforce attendance software APAC",
    ],
    relatedSlugs: ["face-biometric-attendance", "qr-checkpoint-guard-tour"],
    sections: [
      {
        heading: "Distributed posts need more than a wall clock",
        body: [
          "Australian security and FM contracts often span campuses, mines-adjacent facilities, hospitals and retail precincts. A shared tablet at the gate does not prove who was on which post.",
          "Face biometric attendance with liveness checks and geofencing ties each punch to a person and an approved site boundary — reducing proxy punching disputes that erode agency margins.",
        ],
      },
      {
        heading: "Attendance + patrol is the common stack",
        body: [
          "Buyers searching for face recognition attendance apps in Australia usually also need proof of rounds. Smart Patrol Attendance covers punch; Checkpoint covers QR tours; Workforce Duo discounts that pair.",
          "Ticket Complaints Tracking is included so late arrivals, site hazards and client complaints have owners and timelines.",
        ],
      },
      {
        heading: "Why teams evaluate SmartPatrol from overseas",
        body: [
          `${site.company} ships SmartPatrol worldwide with Australia prices in AUD and Android Guards workflows designed for field connectivity. Book a demo to map geofences, shift rules and payroll export needs for your Australian sites.`,
        ],
      },
    ],
  },
  {
    slug: "visitor-management-system-singapore",
    title: "Visitor management system for Singapore buildings",
    description:
      "Digitize lobby and gate visitor logs for Singapore offices, condos and campuses — digital passes, host workflow and cleaner audit trails with SmartPatrol QR Visitor Pass (Mobile App).",
    date: "2026-12-05",
    readingMinutes: 6,
    keywords: [
      "visitor management system Singapore",
      "digital visitor pass Singapore",
      "condo visitor management Singapore",
      "office visitor management system Singapore",
      "visitor entry management software APAC",
      "visitor management for residential Singapore",
    ],
    relatedSlugs: ["visitor-management-system", "vehicle-management-system"],
    sections: [
      {
        heading: "Peak-hour lobbies outgrow paper registers",
        body: [
          "Singapore office towers and condominiums see concentrated morning and evening visitor traffic. Paper registers slow the desk, create incomplete entries and make incident look-backs painful.",
          "A visitor management system keeps gate staff on a consistent checklist — host, purpose, ID capture and pass — with searchable records for security reviews.",
        ],
      },
      {
        heading: "Visitor + vehicle at the same gate",
        body: [
          "Many Singapore sites also need ANPR and boom-barrier control for resident and contractor cars. Gate Duo combines Smart Patrol QR Visitor Pass (Mobile App) with Vehicle (CCTV or mobile ANPR, overstay and blacklist / whitelist SOS).",
          "Roll out one property first, prove queue time and audit quality, then expand across the portfolio.",
        ],
      },
      {
        heading: "How SmartPatrol helps",
        body: [
          `${site.product} Visitor is licensed per site with Ticket Complaints Tracking included. Compare packages on Pricing or book a demo to map lobby vs car-park workflows for your Singapore buildings.`,
        ],
      },
    ],
  },
  {
    slug: "guard-tour-software-uae-saudi",
    title: "Guard tour software for UAE & Saudi Arabia",
    description:
      "QR checkpoint patrol software for security agencies and facilities in the UAE and Saudi Arabia — timestamped rounds, supervisor alerts and multi-site control with SmartPatrol.",
    date: "2026-12-05",
    readingMinutes: 7,
    keywords: [
      "guard tour system UAE",
      "guard tour software Saudi Arabia",
      "QR checkpoint patrol Dubai",
      "security guard patrolling app UAE",
      "patrol management software Middle East",
      "digital guard tour system GCC",
      "security operations software Dubai",
    ],
    relatedSlugs: ["qr-checkpoint-guard-tour", "visitor-management-system"],
    sections: [
      {
        heading: "GCC sites demand proof, not promises",
        body: [
          "Hotels, malls, compounds, industrial cities and critical facilities across Dubai, Abu Dhabi, Riyadh and Jeddah expect documented guard presence. Paper logbooks fail under night-shift pressure and client SLAs.",
          "QR checkpoint patrol software creates a scan trail at each required stop so supervisors see missed rounds before the morning briefing.",
        ],
      },
      {
        heading: "Multi-national crews, one operating model",
        body: [
          "Agencies hiring multilingual guards need an app that is quick to train: scan code, confirm location, escalate tickets with photo evidence.",
          "SmartPatrol Checkpoint plus included Ticket Complaints Tracking keeps patrol exceptions and site complaints in one workflow instead of scattered WhatsApp groups.",
        ],
      },
      {
        heading: "Stack modules as gates and attendance grow",
        body: [
          "Start with Checkpoint for tour compliance. Add Face Attendance for geofence punch, or Gate Duo when visitor passes and ANPR boom barriers matter at the same compound.",
          `${site.company} publishes UAE and Saudi package prices monthly and annually in AED and SAR, with the last 2 months free on annual billing. Book a demo to map checkpoints for your UAE or Saudi sites.`,
        ],
      },
    ],
  },
  {
    slug: "security-operations-software-uk",
    title: "Security operations software for UK facilities",
    description:
      "A practical guide to security guard management and patrol software for UK facilities, estates and multi-site agencies — attendance, QR tours, visitors and gate control.",
    date: "2026-12-05",
    readingMinutes: 7,
    keywords: [
      "security operations software UK",
      "guard tour system UK",
      "security guard management software UK",
      "patrol management software UK",
      "facility security software UK",
      "QR checkpoint patrol UK",
      "workforce security app UK",
    ],
    relatedSlugs: [
      "qr-checkpoint-guard-tour",
      "face-biometric-attendance",
      "visitor-management-system",
    ],
    sections: [
      {
        heading: "UK buyers compare full shift coverage",
        body: [
          "Security operations software in the UK should cover who booked on, which patrol points were hit, which visitors entered and how incidents were closed — not attendance alone.",
          "Estates, FM contractors and in-house teams use the same checklist when evaluating vendors: mobile usability, audit exports and clear commercial packaging.",
        ],
      },
      {
        heading: "Core modules that show up in UK RFPs",
        body: [
          "Workforce: face or geofence attendance to reduce proxy punching.",
          "Patrol: QR or NFC-style checkpoint tours with missed-round alerts.",
          "Gate: visitor management plus vehicle ANPR where car parks are controlled.",
          "Operations: tickets so complaints and hazards have owners.",
        ],
      },
      {
        heading: "How SmartPatrol maps to UK operations",
        body: [
          `${site.product} packages Attendance, Checkpoint, Visitor and Vehicle as single modules or Site Ops Suite. Vision AI remains quote-only for camera-heavy sites.`,
          "Use Pricing for GBP monthly and annual prices, then book a demo to align SOPs with your sites across England, Scotland, Wales or Northern Ireland.",
        ],
      },
    ],
  },
  {
    slug: "anpr-vehicle-management-europe",
    title: "ANPR vehicle management for European site gates",
    description:
      "How European factories, campuses and parks use ANPR boom barriers, check-in / check-out overstay and blacklist / whitelist SOS — and where SmartPatrol ANPR Vehicle (CCTV/Mobile App) fits.",
    date: "2026-12-05",
    readingMinutes: 6,
    keywords: [
      "ANPR software Europe",
      "vehicle entry exit software Europe",
      "ANPR boom barrier Europe",
      "gate vehicle management Europe",
      "automatic number plate recognition software",
      "vehicle blacklist whitelist alert",
      "parking vehicle log software Europe",
    ],
    relatedSlugs: ["vehicle-management-system", "vision-ai-cctv"],
    sections: [
      {
        heading: "Three ways European gates actually run",
        body: [
          "CCTV ANPR: fixed cameras read plates and can open / close the boom via relay — best for busy main lanes.",
          "Mobile ANPR + barrier: guards capture plates on the Guards app when a secondary or temporary gate needs control.",
          "Mobile check-in / check-out: log entry and exit, then alert on overstay so docks and visitor bays stay clear.",
        ],
      },
      {
        heading: "Blacklist and whitelist SOS on every mode",
        body: [
          "Blacklisted plates raise an SOS and can keep the barrier closed. Whitelisted staff or resident fleets can move faster with a desk confirmation alert.",
          "Keep one policy across CCTV and mobile lanes so security rules do not diverge between the main gate and the goods entrance.",
        ],
      },
      {
        heading: "Pair with visitor management",
        body: [
          "Guest cars and contractor vans often need a visitor pass first. Gate Duo combines Smart Patrol QR Visitor Pass (Mobile App) with Vehicle so people and plates share one commercial path.",
          `${site.company} scopes camera angle, lighting and relay wiring during discovery. Contact sales for a European site walkthrough.`,
        ],
      },
    ],
  },
  {
    slug: "best-guard-tour-app-usa",
    title: "Best guard tour app in the USA: what to evaluate in 2026",
    description:
      "How US security companies and facility teams choose a guard tour and QR checkpoint patrol app — must-have features, proof of presence and how SmartPatrol compares.",
    date: "2026-12-05",
    readingMinutes: 7,
    keywords: [
      "best guard tour app USA",
      "guard tour system USA",
      "QR checkpoint patrol software USA",
      "security guard patrolling app United States",
      "patrol management software USA",
      "digital guard tour system USA",
      "security guard management software USA",
    ],
    relatedSlugs: [
      "qr-checkpoint-guard-tour",
      "face-biometric-attendance",
      "visitor-management-system",
    ],
    sections: [
      {
        heading: "What “best” means for US guard tour software",
        body: [
          "The best guard tour app in the USA is the one officers will use on night shifts — clear checkpoint proof, short training time and reports that clients and insurers trust.",
          "Prioritise QR or NFC-style scans with timestamps, GPS or geofence context, exception alerts and a supervisor view that does not require spreadsheet exports.",
        ],
      },
      {
        heading: "Must-have features for US agencies and FM teams",
        body: [
          "Checkpoint guard tour with route history and missed-round alerts.",
          "Face or geofence attendance so proxy punching is harder across multi-state contracts.",
          "Incident / ticket logging with photo evidence.",
          "Visitor and vehicle modules when the same campus also runs a lobby or parking lane.",
          "Transparent monthly and annual USD prices, with the last 2 months free on annual billing.",
        ],
      },
      {
        heading: "How SmartPatrol fits US buyers",
        body: [
          `${site.product} by ${site.company} combines QR checkpoints, attendance, visitor management and vehicle ANPR with boom-barrier control — with Ticket Complaints Tracking included.`,
          "Start with Checkpoint from $249/month, then add modules as posts grow. Book a demo to map your sites, or compare packages on Pricing.",
        ],
      },
      {
        heading: "Evaluation checklist",
        body: [
          "Can a new officer complete a round with under 15 minutes of training?",
          "Can a client see yesterday’s missed checkpoints without calling the branch?",
          "Is pricing clear for one site vs multi-state agencies?",
          "Can you add visitor or ANPR later without ripping out the patrol stack?",
        ],
      },
    ],
  },
  {
    slug: "face-recognition-attendance-software-usa",
    title: "Face recognition attendance software for US security teams",
    description:
      "Why US security and facility teams adopt mobile face biometric attendance with geofencing — and how SmartPatrol reduces buddy punching on multi-site contracts.",
    date: "2026-12-05",
    readingMinutes: 6,
    keywords: [
      "face recognition attendance software USA",
      "face biometric attendance software United States",
      "geofence attendance app USA",
      "security guard attendance system USA",
      "mobile face attendance USA",
      "workforce attendance software USA",
    ],
    relatedSlugs: ["face-biometric-attendance", "qr-checkpoint-guard-tour"],
    sections: [
      {
        heading: "Buddy punching still drains US agency margins",
        body: [
          "When one officer punches for another, clients pay for coverage that never happened. Face recognition attendance with liveness checks makes that harder than PINs or shared tablets.",
          "Geofencing further ties punches to the contracted site instead of a nearby parking lot or break room.",
        ],
      },
      {
        heading: "Attendance + patrol is the usual upgrade path",
        body: [
          "Many US buyers start with Smart Patrol Attendance, then add QR Checkpoint. Workforce Duo discounts Face + QR versus buying both alone.",
          "Included Ticket Complaints Tracking keeps late punches, site issues and client complaints in one operations loop.",
        ],
      },
      {
        heading: "Deploy with clear privacy and site rules",
        body: [
          "Document who is enrolled, where geofences apply and how long attendance images are retained. SmartPatrol demos walk through field enrollment and supervisor review for US site types — warehouses, campuses, hospitals and commercial towers.",
        ],
      },
    ],
  },
  {
    slug: "visitor-management-system-usa",
    title: "Visitor management system for US offices & campuses",
    description:
      "Digitize visitor entry for US offices, apartments and campuses — digital passes, cleaner lobbies and searchable security records with SmartPatrol QR Visitor Pass (Mobile App).",
    date: "2026-12-05",
    readingMinutes: 6,
    keywords: [
      "visitor management system USA",
      "visitor management software United States",
      "digital visitor pass USA",
      "office visitor management system USA",
      "apartment visitor management system USA",
      "visitor entry management software USA",
      "campus visitor management USA",
    ],
    relatedSlugs: ["visitor-management-system", "vehicle-management-system"],
    sections: [
      {
        heading: "US lobbies still lose time to clipboards",
        body: [
          "Office towers, multifamily properties and campuses need faster check-in without sacrificing who-visited-whom records. Paper badges and binders fail during peak hours and after-incident reviews.",
          "A visitor management system standardizes host lookup, purpose, ID capture and pass printing or QR display — with searchable logs for security and compliance teams.",
        ],
      },
      {
        heading: "When to add vehicle ANPR at the same site",
        body: [
          "If parking lanes are as chaotic as the lobby, Gate Duo adds Smart Patrol ANPR Vehicle (CCTV/Mobile App): CCTV or mobile ANPR, boom open/close, overstay alerts and blacklist / whitelist SOS.",
          "Pilot one building, measure queue time and audit completeness, then expand across the portfolio.",
        ],
      },
      {
        heading: "How SmartPatrol helps",
        body: [
          `${site.product} Visitor is priced per site in USD with Ticket Complaints Tracking included. Compare packages on Pricing or book a demo for your US offices and campuses.`,
        ],
      },
    ],
  },
  {
    slug: "anpr-vehicle-management-apac",
    title: "ANPR vehicle management for APAC site gates",
    description:
      "How factories, campuses and condominiums across Malaysia, Singapore and Australia use CCTV / mobile ANPR with boom barriers, overstay alerts and blacklist / whitelist SOS — and where SmartPatrol fits.",
    date: "2026-12-08",
    readingMinutes: 6,
    keywords: [
      "ANPR boom barrier Malaysia",
      "vehicle entry exit software Singapore",
      "ANPR software Australia",
      "gate vehicle management APAC",
      "CCTV ANPR boom barrier Singapore",
      "automatic number plate recognition Malaysia",
    ],
    relatedSlugs: ["vehicle-management-system", "visitor-management-system"],
    sections: [
      {
        heading: "APAC gates need more than a paper register",
        body: [
          "Industrial parks in Johor and Penang, Singapore campuses and Australian logistics yards still lose time writing plate numbers by hand. Peak shift changes create queues and incomplete logs.",
          "CCTV or mobile ANPR with relay-driven boom open/close keeps registered fleet moving while unknown plates stay accountable.",
        ],
      },
      {
        heading: "Match the lane to the right ANPR mode",
        body: [
          "Busy main gates: fixed CCTV ANPR cameras with auto boom open/close.",
          "Secondary or temporary lanes: mobile ANPR on the Guards app when a fixed camera is not justified.",
          "Visitor bays: check-in / check-out with overstay alerts so docks and guest parking stay clear.",
        ],
      },
      {
        heading: "How SmartPatrol ANPR Vehicle fits APAC",
        body: [
          `${site.product} ANPR Vehicle (CCTV/Mobile App) by ${site.company} pairs plate match, boom control and SOS lists with optional Gate Duo visitor passes.`,
          "APAC vehicle package prices are published monthly and annually in each market currency, with the last 2 months free on annual billing. Contact sales for a site walkthrough.",
        ],
      },
    ],
  },
  {
    slug: "face-biometric-attendance-uae",
    title: "Face biometric attendance for UAE & GCC sites",
    description:
      "Geofence face biometric attendance for security and workforce teams in the UAE and wider GCC — cut buddy punching, prove on-site presence and feed cleaner payroll inputs.",
    date: "2026-12-08",
    readingMinutes: 6,
    keywords: [
      "face biometric attendance software UAE",
      "face recognition attendance Dubai",
      "geofence attendance app Saudi Arabia",
      "security guard attendance system GCC",
      "mobile face attendance UAE",
      "workforce attendance software Middle East",
    ],
    relatedSlugs: ["face-biometric-attendance", "qr-checkpoint-guard-tour"],
    sections: [
      {
        heading: "Distributed posts across compounds and towers",
        body: [
          "UAE and Saudi contracts often span hotels, malls, compounds and industrial cities. A shared tablet at one gate does not prove who was on which post.",
          "Face biometric attendance with liveness and geofencing ties each punch to a person and an approved site boundary.",
        ],
      },
      {
        heading: "Attendance + patrol for GCC SLAs",
        body: [
          "Clients expect both booking-on proof and completed guard tours. Pair Face Attendance with QR Checkpoint in Workforce Duo when SLAs demand both.",
          "Ticket Complaints Tracking is included so late arrivals and site hazards have owners before the morning briefing.",
        ],
      },
      {
        heading: "How SmartPatrol helps",
        body: [
          `${site.company} publishes UAE and Saudi attendance package prices monthly and annually in AED and SAR, with the last 2 months free on annual billing. Book a demo to map geofences and shift rules for your UAE or Saudi sites.`,
        ],
      },
    ],
  },
  {
    slug: "visitor-management-system-uae-uk",
    title: "Visitor management for UAE compounds & UK facilities",
    description:
      "Digitize lobby and gate visitor logs for UAE compounds and UK estates — digital passes, host workflow and cleaner audit trails with SmartPatrol QR Visitor Pass (Mobile App).",
    date: "2026-12-08",
    readingMinutes: 6,
    keywords: [
      "visitor management system UAE",
      "visitor management software UK",
      "digital visitor pass Dubai",
      "office visitor management Europe",
      "compound visitor management UAE",
      "estate visitor management UK",
    ],
    relatedSlugs: ["visitor-management-system", "vehicle-management-system"],
    sections: [
      {
        heading: "EMEA lobbies outgrow clipboards",
        body: [
          "Compounds in Dubai and Abu Dhabi, plus UK offices and estates, see concentrated visitor peaks. Paper registers slow the desk and make incident look-backs painful.",
          "A QR visitor pass system keeps staff on a consistent checklist with searchable records for security reviews.",
        ],
      },
      {
        heading: "Visitor + vehicle when parking is controlled",
        body: [
          "Many EMEA sites also need ANPR and boom-barrier control. Gate Duo combines QR Visitor Pass with Vehicle so people and plates share one commercial path.",
          "Pilot one property, measure queue time and audit quality, then expand.",
        ],
      },
      {
        heading: "How SmartPatrol helps",
        body: [
          `${site.product} Visitor is licensed per site with Ticket Complaints Tracking included. Compare packages on Pricing or book a demo for your UAE or UK sites.`,
        ],
      },
    ],
  },
  {
    slug: "anpr-vehicle-management-usa",
    title: "ANPR & boom barrier vehicle management for US sites",
    description:
      "How US campuses, warehouses and offices use license-plate recognition with boom barriers, overstay alerts and blacklist / whitelist SOS — and where SmartPatrol ANPR Vehicle fits.",
    date: "2026-12-08",
    readingMinutes: 6,
    keywords: [
      "ANPR boom barrier USA",
      "vehicle entry exit software United States",
      "automatic number plate recognition software USA",
      "parking vehicle log software USA",
      "gate vehicle management USA",
      "license plate recognition boom barrier USA",
    ],
    relatedSlugs: ["vehicle-management-system", "visitor-management-system"],
    sections: [
      {
        heading: "US gates still lose time to clipboards",
        body: [
          "Warehouses, campuses and office parks across the United States need faster vehicle entry without losing who-entered-when records. Manual plate logs fail during shift changes.",
          "ANPR with boom open/close keeps registered fleet moving and raises SOS on blacklisted plates.",
        ],
      },
      {
        heading: "Three modes US buyers usually need",
        body: [
          "CCTV ANPR on the main lane with relay boom control.",
          "Mobile ANPR for secondary or temporary gates.",
          "Check-in / check-out with overstay alerts for visitor and contractor parking.",
        ],
      },
      {
        heading: "How SmartPatrol fits US buyers",
        body: [
          `${site.product} ANPR Vehicle (CCTV/Mobile App) pairs plate match, boom control and SOS lists with optional Gate Duo visitor passes and published US monthly and annual prices.`,
          "Book a demo to map camera angles, lighting and relay wiring for your US sites.",
        ],
      },
    ],
  },
];

export function getProductPillar(slug: string) {
  return PRODUCT_PILLARS.find((p) => p.slug === slug);
}

export function getBlogPost(slug: string) {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function absoluteUrl(path = "") {
  const base = site.url.replace(/\/$/, "");
  if (!path) return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

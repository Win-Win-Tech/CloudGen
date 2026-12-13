import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

/** Homepage FAQ — written for clarity + featured-snippet eligibility. */
export const HOME_FAQS = [
  {
    question: "What is SmartPatrol?",
    answer:
      "SmartPatrol by CloudGen Technologies is security operations software for India and beyond. It combines face biometric attendance, QR checkpoint guard tour patrols, visitor management, vehicle ANPR with boom-barrier control and blacklist/whitelist SOS, CCTV AI surveillance that triggers SOS alerts, and ticket tracking — with the Guards mobile app for field teams.",
  },
  {
    question: "What is a guard tour system?",
    answer:
      "A guard tour system digitally proves that security staff completed patrol rounds. With SmartPatrol, guards scan QR checkpoints on route; time and location are logged automatically so supervisors and clients can audit every visit.",
  },
  {
    question: "Does SmartPatrol include visitor and vehicle management?",
    answer:
      "Yes. SmartPatrol QR Visitor Pass (Mobile App) issues digital visitor passes with host approval. SmartPatrol ANPR Vehicle (CCTV/Mobile App) runs CCTV ANPR → plate match → barrier open, logs check-in / check-out and overstay, and sends blacklist / whitelist SOS alerts. Buy modules alone or as Gate Duo / Site Ops Suite.",
  },
  {
    question: "How much does SmartPatrol cost?",
    answer:
      "Published Smart Patrol packages start from ₹1,500 per month for Attendance (upto 25 users). Checkpoint is ₹1,810 per month for up to 25 codes. QR Visitor Pass (Mobile App) is ₹2,420 per site upto 25 users; ANPR Vehicle (CCTV/Mobile App) is ₹2,730 per site per CCTV camera. Annual billing is priced at 10× monthly (about two months free). Vision AI and custom builds are quote-only. See Pricing for the full list.",
  },
  {
    question: "Which CCTV AI surveillance solutions does SmartPatrol offer?",
    answer:
      "SmartPatrol CCTV AI surveillance covers people shouting, fighting or falling; people count, gender count and age segregation; vehicle count and overspeed; vehicle number plate extract; vehicle count; restaurant table not clean; and a guest waiting while the waiter has not arrived. Each solution triggers SOS alerts.",
  },
  {
    question: "Who is SmartPatrol for?",
    answer:
      "Security agencies, factories, apartments and societies, hospitals, campuses, and multi-site facility teams that need clear attendance, patrol proof, and gate control without paper registers.",
  },
  {
    question: "Is CloudGen Technologies only available in Madurai?",
    answer:
      "CloudGen Technologies is based in Madurai, Tamil Nadu, and serves security and workforce teams across India. International deployments are supported across APAC, EMEA and US markets — with dedicated country pages under Regions and SmartPatrol packages for local buyers.",
  },
] as const;

export function homeFaqJsonLd() {
  return {
    "@type": "FAQPage",
    "@id": `${absoluteUrl("/")}#faq`,
    mainEntity: HOME_FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function homeServiceListJsonLd() {
  return {
    "@type": "ItemList",
    "@id": `${absoluteUrl("/")}#services`,
    name: `${site.product} core modules`,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Face biometric attendance",
        url: absoluteUrl("/solutions/face-biometric-attendance"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "QR checkpoint guard tour",
        url: absoluteUrl("/solutions/qr-checkpoint-guard-tour"),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Visitor management system",
        url: absoluteUrl("/solutions/visitor-management-system"),
      },
      {
        "@type": "ListItem",
        position: 4,
        name: "Vehicle ANPR & boom barrier gate",
        url: absoluteUrl("/solutions/vehicle-management-system"),
      },
      {
        "@type": "ListItem",
        position: 5,
        name: "CCTV Vision AI",
        url: absoluteUrl("/solutions/vision-ai-cctv"),
      },
      {
        "@type": "ListItem",
        position: 6,
        name: "CCTV AI people incident SOS",
        url: absoluteUrl("/campaigns/cctv-ai/people-incident-sos"),
      },
      {
        "@type": "ListItem",
        position: 7,
        name: "CCTV AI people count and demographics SOS",
        url: absoluteUrl("/campaigns/cctv-ai/people-demographics-sos"),
      },
      {
        "@type": "ListItem",
        position: 8,
        name: "CCTV AI vehicle overspeed SOS",
        url: absoluteUrl("/campaigns/cctv-ai/vehicle-overspeed-sos"),
      },
      {
        "@type": "ListItem",
        position: 9,
        name: "CCTV AI ANPR plate extract SOS",
        url: absoluteUrl("/campaigns/cctv-ai/anpr-extract-sos"),
      },
      {
        "@type": "ListItem",
        position: 10,
        name: "CCTV AI vehicle count SOS",
        url: absoluteUrl("/campaigns/cctv-ai/vehicle-count-sos"),
      },
      {
        "@type": "ListItem",
        position: 11,
        name: "CCTV AI table cleanliness SOS",
        url: absoluteUrl("/campaigns/cctv-ai/table-cleanliness-sos"),
      },
      {
        "@type": "ListItem",
        position: 12,
        name: "CCTV AI waiter response SOS",
        url: absoluteUrl("/campaigns/cctv-ai/waiter-response-sos"),
      },
    ],
  };
}

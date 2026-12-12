import type { Metadata } from "next";
import Link from "next/link";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

const PRIMARY_VIDEO = "/campaigns/anpr-boom-barrier-campaign.mp4";
const PRIMARY_POSTER = "/campaigns/anpr-boom-barrier-campaign-poster.jpg";

export const metadata: Metadata = {
  title: "CCTV ANPR Boom Barrier Campaign Video",
  description:
    "SmartPatrol Vehicle campaign — CCTV ANPR cameras auto open and close boom barriers for registered vehicles, with daily management email reporting from CloudGen Technologies.",
  alternates: {
    canonical: absoluteUrl("/campaigns/anpr-boom-barrier"),
  },
  openGraph: {
    title: "CCTV ANPR + Boom Barrier Campaign | CloudGen SmartPatrol",
    description:
      "Campaign video for SmartPatrol CCTV ANPR plate reads and boom barrier auto open/close for registered vehicles.",
    url: absoluteUrl("/campaigns/anpr-boom-barrier"),
    type: "website",
    videos: [
      {
        url: absoluteUrl(PRIMARY_VIDEO),
        type: "video/mp4",
        width: 1920,
        height: 1080,
      },
    ],
    images: [
      {
        url: absoluteUrl(PRIMARY_POSTER),
        width: 1920,
        height: 1080,
        alt: "SmartPatrol CCTV ANPR boom barrier campaign",
      },
    ],
  },
};

const FEATURES = [
  {
    title: "CCTV ANPR at the gate",
    body: "Gate cameras read number plates as vehicles approach — hands-free for busy main lanes.",
  },
  {
    title: "Registered vehicle match",
    body: "Match plates against staff fleet, residents, vendors and other approved lists.",
  },
  {
    title: "Boom barrier auto open",
    body: "Allowed plates trigger a relay that opens the boom — no manual register at the desk.",
  },
  {
    title: "Auto close after passage",
    body: "After the vehicle passes, the boom closes so the lane stays secure.",
  },
  {
    title: "Blacklist / whitelist SOS",
    body: "Trusted plates get priority open; denied plates can block the boom and alert supervisors.",
  },
  {
    title: "Daily email to management",
    body: "Automated digests keep management informed of gate activity, exceptions and proof of control.",
  },
] as const;

export default function AnprBoomBarrierCampaignPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: "SmartPatrol CCTV ANPR + Boom Barrier — Campaign",
    description:
      "Campaign video for CloudGen SmartPatrol Vehicle: CCTV ANPR and boom barrier auto open/close for registered vehicles.",
    thumbnailUrl: absoluteUrl(PRIMARY_POSTER),
    contentUrl: absoluteUrl(PRIMARY_VIDEO),
    embedUrl: absoluteUrl("/campaigns/anpr-boom-barrier"),
    uploadDate: "2026-12-06",
    duration: "PT1M6S",
    publisher: {
      "@type": "Organization",
      name: site.company,
      logo: absoluteUrl(site.logo),
    },
  };

  return (
    <div className="pb-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="border-b border-[var(--line)] bg-[linear-gradient(160deg,#0b1f36_0%,#123552_48%,#0d2a40_100%)] text-white">
        <div className="shell grid gap-6 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d4af55]">
              Campaign · Animated + Voice
            </p>
            <h1 className="display mt-3 text-4xl font-extrabold leading-tight md:text-5xl">
              CCTV ANPR + Boom Barrier
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80">
              Watch how SmartPatrol Vehicle reads plates on CCTV ANPR cameras,
              auto-opens and closes the boom for registered vehicles, and keeps
              management informed with daily email reporting.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/demo" className="btn-primary">
                Book a demo
              </Link>
              <Link
                href="/solutions/vehicle-management-system"
                className="btn-outline border-white/30 text-white hover:bg-white/10"
              >
                Product details
              </Link>
              <a
                href={PRIMARY_VIDEO}
                download
                className="btn-outline border-white/30 text-white hover:bg-white/10"
              >
                Download MP4
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
            <video
              className="aspect-video w-full"
              controls
              playsInline
              preload="metadata"
              poster={PRIMARY_POSTER}
              aria-label="CCTV ANPR boom barrier campaign video with voice-over"
            >
              <source src={PRIMARY_VIDEO} type="video/mp4" />
            </video>
          </div>
        </div>
      </section>

      <section className="shell py-8">
        <h2 className="display text-3xl font-extrabold text-[var(--ink)]">
          What this campaign covers
        </h2>
        <p className="mt-2 max-w-2xl text-[var(--steel)]">
          Camera-first vehicle gate control for factories, campuses, societies
          and multi-site security operations.
        </p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((item, index) => (
            <li key={item.title} className="border-t border-[var(--line)] pt-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--teal-deep)]">
                Feature {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-2 text-lg font-bold text-[var(--ink)]">
                {item.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--steel)]">
                {item.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="shell py-8">
        <SolutionsSummaryTable heading="Solutions summary" />
      </section>

      <section className="border-t border-[var(--line)] bg-[#eef2f6]">
        <div className="shell grid gap-6 py-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h2 className="display text-2xl font-extrabold">{site.company}</h2>
            <p className="mt-2 text-sm text-[var(--steel)]">
              SmartPatrol | AI-Powered Smart Patrol Solutions
            </p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--navy)]">
              Mobile: {site.phone}
              <br />
              Email:{" "}
              <a
                href={`mailto:${site.email}`}
                className="font-semibold text-[var(--teal-deep)]"
              >
                {site.email}
              </a>
              <br />
              Website:{" "}
              <a
                href={site.companyUrl}
                className="font-semibold text-[var(--teal-deep)]"
              >
                {site.companyUrl}
              </a>
            </p>
            <p className="mt-3 text-xs text-[var(--steel)]">
              Workforce Management · Security Operations · CCTV AI Analytics ·
              Incident Management
            </p>
          </div>
          <Link href="/contact" className="btn-primary">
            Get in touch
          </Link>
        </div>
      </section>
    </div>
  );
}

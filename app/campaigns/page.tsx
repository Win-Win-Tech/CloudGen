import type { Metadata } from "next";
import Link from "next/link";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCampaignPath,
  cctvAiPosterPath,
} from "@/lib/cctvAiCampaigns";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "SmartPatrol Campaign Videos",
  description:
    "CloudGen SmartPatrol campaigns — face biometric attendance, QR checkpoint patrol, visitor management, CCTV ANPR boom barrier control, and CCTV AI surveillance SOS campaigns for APAC, EMEA and the US.",
  alternates: {
    canonical: absoluteUrl("/campaigns"),
  },
};

const CAMPAIGNS = [
  {
    href: "/campaigns/anpr-boom-barrier",
    title: "CCTV ANPR + Boom Barrier",
    body: "Plate reads on gate cameras, auto open/close for registered vehicles, daily management email.",
    poster: "/campaigns/anpr-boom-barrier-campaign-poster.jpg",
  },
  {
    href: "/campaigns/face-biometric-attendance",
    title: "Face Biometric Attendance",
    body: "Guards punch with face + liveness and geofence checks on the Guards app.",
    poster: "/campaigns/face-biometric-attendance-campaign-poster.jpg",
  },
  {
    href: "/campaigns/qr-checkpoint-patrol",
    title: "QR Checkpoint Patrol",
    body: "Walk the route, scan QR codes — time and location proof for every round.",
    poster: "/campaigns/qr-checkpoint-patrol-campaign-poster.jpg",
  },
  {
    href: "/campaigns/visitor-management",
    title: "Visitor Management",
    body: "QR visitor passes, host SOS alerts, zone and long-stay alerts, checkout.",
    poster: "/campaigns/visitor-management-animated-vo-poster.jpg",
  },
] as const;

export default function CampaignsIndexPage() {
  return (
    <div className="pb-10">
      <section className="border-b border-[var(--line)] bg-[linear-gradient(160deg,#0b1f36_0%,#123552_48%,#0d2a40_100%)] text-white">
        <div className="shell py-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d4af55]">
            Campaign library
          </p>
          <h1 className="display mt-3 text-4xl font-extrabold md:text-5xl">
            SmartPatrol videos
          </h1>
          <p className="mt-4 max-w-2xl text-base text-white/80">
            Product explainers for {site.company} — attendance, patrol, visitor
            control, CCTV ANPR boom barriers, and CCTV AI surveillance.
          </p>
        </div>
      </section>

      <section className="shell py-8">
        <SolutionsSummaryTable heading="Solutions summary" />
      </section>

      <section className="shell py-8">
        <ul className="grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          {CAMPAIGNS.map((c) => (
            <li key={c.href} className="flex flex-col">
              <Link
                href={c.href}
                className="group overflow-hidden rounded-2xl border border-[var(--line)] bg-black"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={c.poster}
                  alt=""
                  className="aspect-video w-full object-cover opacity-95 transition group-hover:opacity-100"
                />
              </Link>
              <h2 className="mt-4 text-xl font-bold text-[var(--ink)]">
                <Link href={c.href} className="hover:text-[var(--teal-deep)]">
                  {c.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--steel)]">
                {c.body}
              </p>
              <Link
                href={c.href}
                className="mt-3 text-sm font-semibold text-[var(--teal-deep)] hover:underline"
              >
                Watch campaign
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="shell pb-8">
        <SolutionsSummaryTable
          heading="CCTV AI surveillance solutions"
          intro="Camera solutions that detect an event and trigger SOS alerts."
          scope="cctv"
        />
      </section>

      <section className="shell pb-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="display text-3xl font-extrabold text-[var(--ink)]">
              CCTV AI Surveillance
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--steel)]">
              Camera campaigns that detect an event and trigger SOS alerts, with
              country pages across APAC, EMEA and the US.
            </p>
          </div>
          <Link
            href="/campaigns/cctv-ai"
            className="text-sm font-semibold text-[var(--teal-deep)] hover:underline"
          >
            All CCTV AI campaigns
          </Link>
        </div>
        <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {CCTV_AI_CAMPAIGNS.map((campaign) => (
            <li key={campaign.slug} className="flex flex-col">
              <Link
                href={cctvAiCampaignPath(campaign.slug)}
                className="group overflow-hidden rounded-2xl border border-[var(--line)] bg-black"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cctvAiPosterPath(campaign.slug)}
                  alt=""
                  className="aspect-video w-full object-cover opacity-95 transition group-hover:opacity-100"
                />
              </Link>
              <h3 className="mt-3 text-lg font-bold text-[var(--ink)]">
                <Link
                  href={cctvAiCampaignPath(campaign.slug)}
                  className="hover:text-[var(--teal-deep)]"
                >
                  {campaign.shortTitle}
                </Link>
              </h3>
              <p className="mt-1 text-sm text-[var(--steel)]">{campaign.flow}</p>
              <Link
                href={cctvAiCampaignPath(campaign.slug)}
                className="mt-2 inline-block text-sm font-semibold text-[var(--teal-deep)] hover:underline"
              >
                Watch campaign
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

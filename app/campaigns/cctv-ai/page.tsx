import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCampaignPath,
  cctvAiImagePath,
} from "@/lib/cctvAiCampaigns";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { absoluteUrl } from "@/lib/seo";
import { SEO_COUNTRIES } from "@/lib/seoCountries";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "CCTV AI Surveillance Campaigns — SOS Alerts",
  description:
    "CloudGen CCTV AI surveillance campaigns: incident detection, people count, vehicle count, overspeed, ANPR plate extract, restaurant table cleanliness and waiter response — each triggering SOS alerts. Country pages for APAC, EMEA and the US.",
  alternates: { canonical: absoluteUrl("/campaigns/cctv-ai") },
  keywords: [
    "CCTV AI surveillance",
    "CCTV SOS alerts",
    "CCTV people counting",
    "CCTV ANPR SOS",
    "restaurant table monitoring AI",
  ],
};

export default function CctvAiCampaignsIndexPage() {
  return (
    <div className="pb-10">
      <section className="border-b border-[var(--line)] bg-[linear-gradient(160deg,#0b1f36_0%,#123552_48%,#0d2a40_100%)] text-white">
        <div className="shell py-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d4af55]">
            CCTV AI surveillance
          </p>
          <h1 className="display mt-3 text-4xl font-extrabold md:text-5xl">
            CCTV AI Surveillance Solutions
          </h1>
          <p className="mt-4 max-w-2xl text-base text-white/80">
            Seven camera solutions from {site.company}. Each flow detects an
            event and triggers an SOS alert. Dedicated pages cover{" "}
            {SEO_COUNTRIES.length} markets across India, APAC, EMEA and the US.
          </p>
        </div>
      </section>

      <section className="shell py-8">
        <SolutionsSummaryTable
          heading="CCTV AI surveillance solutions"
          intro="Seven camera solutions. Each detects an event and triggers an SOS alert."
          scope="cctv"
        />
      </section>

      <section className="shell py-8">
        <ul className="grid gap-6 md:grid-cols-2">
          {CCTV_AI_CAMPAIGNS.map((campaign) => (
            <li
              key={campaign.slug}
              className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white"
            >
              <Link href={cctvAiCampaignPath(campaign.slug)} className="relative block aspect-video bg-[#10283a]">
                <Image
                  src={cctvAiImagePath(campaign.slug)}
                  alt={campaign.imageAlt}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-contain object-center"
                />
              </Link>
              <div className="p-5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--teal-deep)]">
                SOS alerts
              </p>
              <h2 className="mt-2 text-xl font-bold text-[var(--ink)]">
                <Link
                  href={cctvAiCampaignPath(campaign.slug)}
                  className="hover:text-[var(--teal-deep)]"
                >
                  {campaign.title}
                </Link>
              </h2>
              <p className="mt-3 text-sm font-semibold leading-snug text-[var(--navy)]">
                {campaign.problem}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--steel)]">
                {campaign.solution}
              </p>
              <Link
                href={cctvAiCampaignPath(campaign.slug)}
                className="mt-3 inline-block text-sm font-semibold text-[var(--teal-deep)] hover:underline"
              >
                View solution
              </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

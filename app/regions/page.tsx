import type { Metadata } from "next";
import Link from "next/link";
import {
  countriesByRegion,
  regionLabel,
  SEO_COUNTRIES,
  type SeoMacroRegion,
} from "@/lib/seoCountries";
import { CctvAiSolutionsGrid } from "@/components/CctvAiSolutionsGrid";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "SmartPatrol by country — APAC, EMEA & US",
  description: `Explore ${site.product} security operations software for ${SEO_COUNTRIES.length}+ countries and markets across India, APAC, EMEA and the US — face attendance, QR patrol, visitor passes, ANPR vehicle gates and CCTV AI surveillance SOS campaigns.`,
  alternates: { canonical: absoluteUrl("/regions") },
  keywords: [
    "SmartPatrol APAC",
    "SmartPatrol EMEA",
    "SmartPatrol USA",
    "guard tour system international",
    "visitor management system worldwide",
    "ANPR boom barrier software",
  ],
};

const ORDER: SeoMacroRegion[] = ["apac", "emea", "us", "india"];

export default function RegionsIndexPage() {
  return (
    <div className="pb-10">
      <section className="border-b border-[var(--line)] bg-white py-8">
        <div className="shell max-w-3xl">
          <p className="eyebrow">International SEO</p>
          <h1 className="display mt-2 text-4xl font-extrabold sm:text-5xl">
            SmartPatrol across APAC, EMEA & the US
          </h1>
          <p className="mt-4 text-lg text-[var(--steel)]">
            Country and market landing pages for face biometric attendance, QR
            checkpoint patrol, visitor pass management, ANPR boom-barrier
            vehicle control and CCTV AI surveillance SOS campaigns — built for
            buyers searching in their local market.
          </p>
        </div>
      </section>

      <section className="shell py-8">
        <SolutionsSummaryTable
          heading="Solutions across APAC, EMEA and the US"
          intro="Open a solution, then use the country pages for local search across each region."
        />
      </section>

      <section className="shell space-y-8 py-8">
        {ORDER.map((region) => {
          const countries = countriesByRegion(region);
          return (
            <div key={region}>
              <h2 className="display text-2xl font-extrabold">
                {regionLabel(region)}
              </h2>
              <p className="mt-1 text-sm text-[var(--steel)]">
                {countries.length} markets
              </p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {countries.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/regions/${c.slug}`}
                      className="block rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--teal-deep)] hover:text-[var(--teal-deep)]"
                    >
                      {c.name}
                      <span className="mt-1 block text-xs font-medium text-[var(--steel)]">
                        {c.hubs.slice(0, 2).join(" · ")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      <section className="shell pb-8">
        <CctvAiSolutionsGrid
          heading="CCTV AI surveillance solutions by market"
          intro="Each CCTV AI surveillance solution has country pages across APAC, EMEA and the US."
        />
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import { CctvAiSolutionsGrid } from "@/components/CctvAiSolutionsGrid";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { PackagePricingCalculator } from "@/components/PackagePricingCalculator";
import { PlanComparison } from "@/components/PlanComparison";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "SmartPatrol Pricing | Guard Tour & Attendance Packages India",
  description: `${site.product} pricing — Attendance & Checkpoint from ₹2,500/mo in India, with APAC, EMEA and US monthly and annual prices for each market. Annual = 10× monthly, so the last 2 months are free. Ticket Complaints Tracking included.`,
  keywords: [
    "SmartPatrol pricing",
    "Smart Patrol packages",
    "guard tour software pricing India",
    "security workforce software subscription",
  ],
  alternates: { canonical: absoluteUrl("/pricing") },
  openGraph: { url: absoluteUrl("/pricing") },
};

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="pb-12">
      <section className="border-b border-[var(--line)] bg-white py-6">
        <div className="shell">
          <h1 className="display text-2xl font-extrabold sm:text-3xl">Pricing</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--steel)]">
            Choose Monthly or Annual (2 months free). Slide or type the capacity
            you need — users and codes from 25 to 100, sites and cameras from 1 to
            10 — and the price recalculates for every package and country. India prices are in INR. United States prices are in USD.
            Every other country shows its own currency, converted from the US list
            by market and exchange rate. Razorpay collects the INR equivalent.
          </p>
        </div>
      </section>

      <section className="shell py-6">
        <PackagePricingCalculator initialCountry={params.country || "india"} />
      </section>

      <section className="shell py-8">
        <SolutionsSummaryTable heading="Solutions summary" />
      </section>

      <section className="shell border-t border-[var(--line)] py-8">
        <PlanComparison />
      </section>

      <section className="shell border-t border-[var(--line)] py-8">
        <CctvAiSolutionsGrid
          heading="CCTV AI surveillance solutions"
          intro="These camera solutions are quoted with Vision AI. Each detects a site event and triggers SOS alerts."
        />
      </section>
    </div>
  );
}

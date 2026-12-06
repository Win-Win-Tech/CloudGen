import type { Metadata } from "next";
import Link from "next/link";
import { PackagePricingCalculator } from "@/components/PackagePricingCalculator";
import { PlanComparison } from "@/components/PlanComparison";
import { site } from "@/lib/site";
import { ANNUAL_MONTHS_CHARGED, formatUSD } from "@/lib/solutions";

export const metadata: Metadata = {
  title: "SmartPatrol Pricing | Guard Tour & Attendance Packages India",
  description: `${site.product} pricing — Attendance, Checkpoint, Visitor, Vehicle ANPR / boom barrier, Workforce Duo, Gate Duo and Site Ops Suite. USD LUT or INR GST. Ticket Complaints Tracking included.`,
  keywords: [
    "SmartPatrol pricing",
    "Smart Patrol packages",
    "guard tour software pricing India",
    "security workforce software subscription",
  ],
};

const pricingNotes = [
  {
    title: "Start with one module",
    body: "Attendance or Checkpoint from $49/mo. Visitor or Vehicle from $79/mo. Scale capacity with the sliders.",
  },
  {
    title: "Save with bundles",
    body: "Workforce Duo, Gate Duo and Site Ops Suite cost less than buying the same modules alone.",
  },
  {
    title: "Annual = 2 months free",
    body: `Pay for ${ANNUAL_MONTHS_CHARGED} months, get 12 months access. Tickets are included on every package.`,
  },
] as const;

export default function PricingPage() {
  return (
    <div className="pb-16">
      <section className="border-b border-[var(--line)] bg-[linear-gradient(165deg,#ffffff_0%,#f3f8fb_55%,#eef5f8_100%)] py-10 sm:py-14">
        <div className="shell max-w-3xl">
          <p className="eyebrow">Product pricing</p>
          <h1 className="display mt-2 text-4xl font-extrabold sm:text-5xl">
            Clear SmartPatrol packages
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[var(--steel)]">
            Pick the module or bundle that matches your site. Prices start at{" "}
            {formatUSD(49)}/mo. Choose monthly or annual billing, set capacity,
            then subscribe — or request a quote for Vision AI and custom work.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#configure" className="btn-primary">
              Configure a package
            </a>
            <Link href="/solutions" className="btn-outline">
              Browse products
            </Link>
          </div>
        </div>
      </section>

      <section className="shell py-10 sm:py-12">
        <div className="grid gap-6 md:grid-cols-3">
          {pricingNotes.map((item) => (
            <div key={item.title} className="border-l-2 border-[var(--teal)] pl-4">
              <h2 className="display text-lg font-bold text-[var(--ink)]">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--steel)]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="configure" className="scroll-mt-24 border-y border-[var(--line)] bg-white/80 py-10 sm:py-12">
        <div className="shell">
          <div className="mb-8 max-w-2xl">
            <p className="eyebrow">Build your plan</p>
            <h2 className="display mt-2 text-3xl font-extrabold sm:text-4xl">
              Choose package, capacity and currency
            </h2>
            <p className="mt-3 text-[var(--steel)] leading-relaxed">
              Select a SmartPatrol product below. Amounts update for USD (LUT),
              INR (GST) and local estimates. Checkout collects INR via Razorpay.
            </p>
          </div>
          <PackagePricingCalculator />
        </div>
      </section>

      <section className="shell py-12 sm:py-14">
        <PlanComparison />
      </section>

      <section className="border-t border-[var(--line)] bg-[linear-gradient(180deg,#f4f7fb_0%,#ffffff_100%)] py-12 sm:py-14">
        <div className="shell flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="display text-2xl font-extrabold sm:text-3xl">
              Not sure which package fits?
            </h2>
            <p className="mt-2 text-[var(--steel)] leading-relaxed">
              We will map Attendance, Checkpoint, Visitor or Vehicle to how your
              sites run today — usually in one short demo.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/demo" className="btn-primary">
              Book a demo
            </Link>
            <Link href="/contact" className="btn-outline">
              Contact sales
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

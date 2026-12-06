import type { Metadata } from "next";
import Link from "next/link";
import { SolutionPackages } from "@/components/SolutionPackages";
import { PRODUCT_PILLARS, absoluteUrl } from "@/lib/seo";
import {
  SOLUTIONS,
  type Solution,
} from "@/lib/solutions";

export const metadata: Metadata = {
  keywords: [
    "security guard management software India",
    "guard tour system India",
    "face biometric attendance software India",
    "visitor management system India",
    "vehicle entry exit software",
    "ANPR boom barrier India",
    "SmartPatrol solutions",
  ],
  title: "Security Guard Management Software India | SmartPatrol Solutions",
  description:
    "SmartPatrol solutions for India — guard tour QR patrol, face biometric attendance, visitor & vehicle ANPR / boom-barrier gates, CCTV Vision AI and custom builds.",
  alternates: { canonical: absoluteUrl("/solutions") },
};

const CORE_PRODUCTS = [
  {
    title: "Attendance",
    body: "Face biometric check-in with liveness checks — know who is on duty and when.",
    href: "/solutions/face-biometric-attendance",
    priceFrom: "$49/mo",
  },
  {
    title: "Checkpoint patrol",
    body: "Guards scan QR points on route. Time and location are logged automatically.",
    href: "/solutions/qr-checkpoint-guard-tour",
    priceFrom: "$49/mo",
  },
  {
    title: "Visitor gate",
    body: "Digital visitor passes, host approval, and a clear entry trail for every guest.",
    href: "/solutions/visitor-management-system",
    priceFrom: "$79/mo",
  },
  {
    title: "Vehicle gate (ANPR)",
    body: "CCTV or mobile plate read, boom barrier control, overstay and SOS lists.",
    href: "/solutions/vehicle-management-system",
    priceFrom: "$79/mo",
  },
] as const;

const CATEGORY_ORDER: {
  id: Solution["category"];
  title: string;
  subtitle: string;
}[] = [
  {
    id: "workforce",
    title: "Attendance",
    subtitle: "Face biometric attendance — sold as Smart Patrol Attendance.",
  },
  {
    id: "security",
    title: "Checkpoint · Visitor · Vehicle",
    subtitle: "QR patrol and gate modules — alone or in Duo / Site Ops Suite.",
  },
  {
    id: "operations",
    title: "Industry Suite & Ticketing",
    subtitle: "Ticket Complaints Tracking on every package · Industry Suite on quote.",
  },
  {
    id: "cctv",
    title: "Vision AI",
    subtitle: "CCTV attendance, people counting, ANPR and ID OCR — quote only.",
  },
  {
    id: "custom",
    title: "Custom Build",
    subtitle: "Web apps, mobile apps and modern websites — quote only.",
  },
];

export default function SolutionsPage() {
  return (
    <div className="pb-16">
      <section className="border-b border-[var(--line)] bg-[linear-gradient(165deg,#ffffff_0%,#f3f8fb_55%,#eef5f8_100%)] py-12 sm:py-14">
        <div className="shell max-w-3xl">
          <p className="eyebrow">Product</p>
          <h1 className="display mt-2 text-4xl font-extrabold sm:text-5xl">
            SmartPatrol products for site security
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[var(--steel)]">
            Four core modules for attendance, patrols, visitors and vehicle gates —
            plus bundles, Vision AI and custom builds. Start with one product or
            run the full Site Ops Suite.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/pricing" className="btn-primary">
              View pricing
            </Link>
            <Link href="#packages" className="btn-outline">
              See packages
            </Link>
          </div>
        </div>
      </section>

      <section className="shell py-12 sm:py-14">
        <div className="max-w-2xl">
          <p className="eyebrow">Core products</p>
          <h2 className="display mt-2 text-3xl font-extrabold sm:text-4xl">
            What SmartPatrol sells
          </h2>
          <p className="mt-3 text-[var(--steel)] leading-relaxed">
            Each module can be purchased alone. Ticket Complaints Tracking ships
            with every package.
          </p>
        </div>
        <div className="mt-10 grid gap-8 sm:grid-cols-2">
          {CORE_PRODUCTS.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group block border-l-2 border-[var(--teal)] pl-5 transition hover:border-[var(--orange)]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="display text-xl font-bold text-[var(--ink)] group-hover:text-[var(--teal-deep)]">
                  {item.title}
                </h3>
                <span className="text-sm font-bold text-[var(--teal-deep)]">
                  from {item.priceFrom}
                </span>
              </div>
              <p className="mt-2 text-[var(--steel)] leading-relaxed">{item.body}</p>
              <span className="mt-3 inline-block text-sm font-semibold text-[var(--teal-deep)]">
                Learn more →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-white/80 py-12">
        <div className="shell">
          <h2 className="display text-2xl font-extrabold">Product guides</h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--steel)]">
            Deep-dive pages for the searches buyers use most — attendance, QR
            guard tour, visitor, vehicle ANPR and Vision AI.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3">
            {PRODUCT_PILLARS.map((pillar) => (
              <Link
                key={pillar.slug}
                href={`/solutions/${pillar.slug}`}
                className="border-b border-[var(--line)] pb-0.5 text-sm font-semibold text-[var(--navy)] hover:border-[var(--teal)] hover:text-[var(--teal-deep)]"
              >
                {pillar.title}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="packages" className="scroll-mt-24 shell py-14">
        <SolutionPackages />
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/pricing" className="btn-primary">
            Configure package pricing
          </Link>
          <Link href="/demo" className="btn-outline">
            Book a demo
          </Link>
        </div>
      </section>

      <section className="border-t border-[var(--line)] bg-[#f7fafc] py-12">
        <div className="shell space-y-10">
          <div className="max-w-2xl">
            <p className="eyebrow">Full catalog</p>
            <h2 className="display mt-2 text-3xl font-extrabold">
              Everything CloudGen builds
            </h2>
            <p className="mt-3 text-[var(--steel)] leading-relaxed">
              Fifteen offerings across workforce, security, Vision AI, industry
              and custom delivery — packaged as Smart Patrol products above.
            </p>
          </div>
          {CATEGORY_ORDER.map((category, index) => {
            const items = SOLUTIONS.filter((s) => s.category === category.id);
            return (
              <div key={category.id}>
                <p className="text-xs font-bold tracking-[0.14em] text-[var(--teal)]">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="display mt-2 text-2xl font-bold">{category.title}</h3>
                <p className="mt-1 text-sm font-semibold text-[var(--steel)]">
                  {category.subtitle}
                </p>
                <div className="mt-5 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {items.map((solution) => (
                    <article
                      key={solution.id}
                      className="border-t border-[var(--line)] pt-4"
                    >
                      <p className="text-xs font-bold uppercase tracking-wide text-[var(--teal-deep)]">
                        {solution.platform}
                      </p>
                      <h4 className="mt-2 text-lg font-bold text-[var(--ink)]">
                        {solution.name}
                      </h4>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--steel)]">
                        {solution.summary}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

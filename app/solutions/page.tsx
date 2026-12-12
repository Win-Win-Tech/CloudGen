import type { Metadata } from "next";
import Link from "next/link";
import { CctvAiSolutionsGrid } from "@/components/CctvAiSolutionsGrid";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { SolutionPackages } from "@/components/SolutionPackages";
import { PRODUCT_PILLARS, absoluteUrl } from "@/lib/seo";
import {
  SOLUTIONS,
  VALUE_PROPS,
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
    "CCTV AI surveillance",
    "CCTV SOS alerts",
    "SmartPatrol solutions",
  ],
  title: "Security Guard Management Software India | SmartPatrol Solutions",
  description:
    "SmartPatrol solutions for India — guard tour QR patrol, face biometric attendance, visitor & vehicle ANPR / boom-barrier gates, CCTV Vision AI, CCTV AI surveillance SOS solutions and custom builds.",
  alternates: { canonical: absoluteUrl("/solutions") },
};

const CATEGORY_ORDER: {
  id: Solution["category"];
  title: string;
  subtitle: string;
}[] = [
  {
    id: "workforce",
    title: "Smart Patrol Attendance",
    subtitle: "Face biometric attendance — sold as Smart Patrol Attendance.",
  },
  {
    id: "security",
    title: "Smart Patrol Checkpoint · Visitor · Vehicle",
    subtitle: "QR patrol and gate modules — alone or in Duo / Site Ops Suite.",
  },
  {
    id: "operations",
    title: "Smart Patrol Industry Suite & Ticketing",
    subtitle: "Ticket Complaints Tracking on every package · Industry Suite on quote.",
  },
  {
    id: "cctv",
    title: "Smart Patrol Vision AI",
    subtitle:
      "CCTV attendance, people counting, ANPR, ID OCR and CCTV AI surveillance SOS solutions — quote only.",
  },
  {
    id: "custom",
    title: "Smart Patrol Custom Build",
    subtitle: "Web apps, mobile apps and modern websites — quote only.",
  },
];

export default function SolutionsPage() {
  return (
    <div className="pb-10">
      <section className="shell py-8">
        <div className="max-w-3xl">
          <p className="eyebrow">Product catalog</p>
          <h1 className="display mt-2 text-4xl font-extrabold">
            AI-powered Smart Patrol solutions
          </h1>
          <p className="mt-3 text-[var(--steel)]">
            Smarter solutions. Safer communities. {SOLUTIONS.length} CloudGen
            offerings across workforce, security, Vision AI, CCTV AI surveillance,
            industry and custom delivery — available as competitive Smart Patrol
            packages.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_PROPS.map((item) => (
            <div key={item.title} className="card-panel p-5">
              <p className="font-bold text-[var(--ink)]">{item.title}</p>
              <p className="mt-2 text-sm text-[var(--steel)]">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-6">
          <SolutionsSummaryTable heading="Solutions summary" />
        </div>

        <div className="mt-6">
          <h2 className="display text-2xl font-extrabold">Top solution guides</h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--steel)]">
            Deep-dive landing pages for the searches buyers use most — attendance,
            QR guard tour, visitor, vehicle ANPR and Vision AI.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCT_PILLARS.map((pillar) => (
              <Link
                key={pillar.slug}
                href={`/solutions/${pillar.slug}`}
                className="rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--navy)] hover:border-[var(--teal)] hover:text-[var(--teal-deep)]"
              >
                {pillar.title}
              </Link>
            ))}
            {SOLUTIONS.filter((solution) => solution.href).map((solution) => (
              <Link
                key={solution.id}
                href={solution.href!}
                className="rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--navy)] hover:border-[var(--teal)] hover:text-[var(--teal-deep)]"
              >
                {solution.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-[#f7fafc] py-8">
        <div className="shell space-y-6">
          {CATEGORY_ORDER.map((category, index) => {
            const items = SOLUTIONS.filter((s) => s.category === category.id);
            return (
              <div key={category.id}>
                <p className="text-xs font-bold tracking-[0.14em] text-[var(--teal)]">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h2 className="display mt-2 text-3xl font-bold">{category.title}</h2>
                <p className="mt-1 font-semibold text-[var(--steel)]">
                  {category.subtitle}
                </p>
                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {items.map((solution) => (
                    <article key={solution.id} className="card-panel p-5">
                      <p className="text-xs font-bold uppercase tracking-wide text-[var(--teal-deep)]">
                        {solution.platform}
                      </p>
                      <h3 className="mt-2 text-lg font-bold text-[var(--ink)]">
                        {solution.href ? (
                          <Link
                            href={solution.href}
                            className="hover:text-[var(--teal-deep)]"
                          >
                            {solution.name}
                          </Link>
                        ) : (
                          solution.name
                        )}
                      </h3>
                      <p className="mt-2 text-sm text-[var(--navy)]">
                        {solution.summary}
                      </p>
                      {solution.href ? (
                        <Link
                          href={solution.href}
                          className="mt-3 inline-block text-sm font-semibold text-[var(--teal-deep)] hover:underline"
                        >
                          View solution →
                        </Link>
                      ) : null}
                    </article>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="shell py-8">
        <SolutionsSummaryTable
          heading="CCTV AI surveillance solutions"
          intro="Seven camera solutions, each ending in an SOS alert."
          scope="cctv"
        />
        <div className="mt-6">
          <CctvAiSolutionsGrid heading="All CCTV AI surveillance solutions" />
        </div>
      </section>

      <section className="shell py-8">
        <SolutionPackages />
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/pricing" className="btn-primary">
            Compare package pricing
          </Link>
          <Link href="/demo" className="btn-outline">
            Book a demo
          </Link>
        </div>
      </section>
    </div>
  );
}

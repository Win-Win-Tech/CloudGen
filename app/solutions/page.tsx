import type { Metadata } from "next";
import Link from "next/link";
import { CctvAiSolutionsGrid } from "@/components/CctvAiSolutionsGrid";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { SolutionPackages } from "@/components/SolutionPackages";
import { absoluteUrl } from "@/lib/seo";
import {
  CORE_SOLUTION_LINKS,
  SOLUTIONS,
  VALUE_PROPS,
  type Solution,
} from "@/lib/solutions";
import { CCTV_AI_CAMPAIGNS, cctvAiCampaignPath } from "@/lib/cctvAiCampaigns";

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

const CATALOG_SECTIONS: {
  id: string;
  title: string;
  subtitle: string;
  items: Solution[];
}[] = [
  {
    id: "workforce",
    title: "Attendance",
    subtitle: "Face biometric attendance — sold as Smart Patrol Attendance.",
    items: SOLUTIONS.filter((solution) => solution.category === "workforce"),
  },
  {
    id: "security",
    title: "QR code checkpoint scan · Visitor management · Vehicle management",
    subtitle: "Checkpoint and gate modules — alone or in Duo / Site Ops Suite.",
    items: SOLUTIONS.filter((solution) => solution.category === "security"),
  },
  {
    id: "incident",
    title: "Incident management",
    subtitle: "Site incidents and complaints, tracked until each ticket is closed.",
    items: SOLUTIONS.filter((solution) => solution.id === "command-centre"),
  },
  {
    id: "cctv",
    title: "CCTV AI solutions",
    subtitle:
      "Camera solutions that detect a site event and trigger SOS alerts, plus Vision AI quotes.",
    items: SOLUTIONS.filter((solution) => solution.category === "cctv"),
  },
  {
    id: "operations",
    title: "Smart Patrol Industry Suite",
    subtitle: "Hospital, appointment and pharmacy workflows — quote only.",
    items: SOLUTIONS.filter(
      (solution) => solution.category === "operations" && solution.id !== "command-centre",
    ),
  },
  {
    id: "custom",
    title: "Smart Patrol Custom Build",
    subtitle: "Web apps, mobile apps and modern websites — quote only.",
    items: SOLUTIONS.filter((solution) => solution.category === "custom"),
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
            Attendance, QR code checkpoint scan, visitor management, vehicle
            management and incident management, followed by CCTV AI solutions.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_SOLUTION_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--navy)] hover:border-[var(--teal)] hover:text-[var(--teal-deep)]"
              >
                {item.label}
              </Link>
            ))}
            {CCTV_AI_CAMPAIGNS.map((campaign) => (
              <Link
                key={campaign.slug}
                href={cctvAiCampaignPath(campaign.slug)}
                className="rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--navy)] hover:border-[var(--teal)] hover:text-[var(--teal-deep)]"
              >
                {campaign.shortTitle}
              </Link>
            ))}
            <Link
              href="/solutions/vision-ai-cctv"
              className="rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--navy)] hover:border-[var(--teal)] hover:text-[var(--teal-deep)]"
            >
              Vision AI CCTV
            </Link>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-[#f7fafc] py-8">
        <div className="shell space-y-6">
          {CATALOG_SECTIONS.map((category, index) => {
            const items = category.items;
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
        <CctvAiSolutionsGrid heading="All CCTV AI surveillance solutions" />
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

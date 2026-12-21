import type { Metadata } from "next";
import Link from "next/link";
import { CctvAiSolutionsGrid } from "@/components/CctvAiSolutionsGrid";
import { WhatsAppLink } from "@/components/WhatsAppChat";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";
import { SOLUTIONS, type Solution } from "@/lib/solutions";

export const metadata: Metadata = {
  title: "About CloudGen Technologies Madurai | SmartPatrol",
  description: `About ${site.company} in Madurai, Tamil Nadu — builders of SmartPatrol / Guards guard tour, face attendance, visitor and vehicle ANPR / boom-barrier software for India.`,
  keywords: [
    "CloudGen Technologies Madurai",
    "SmartPatrol Madurai",
    "security software Madurai",
    "guard management Tamil Nadu",
  ],
  alternates: { canonical: absoluteUrl("/about") },
  openGraph: { url: absoluteUrl("/about") },
};

const CATALOG_SECTIONS: { id: string; label: string; items: Solution[] }[] = [
  {
    id: "workforce",
    label: "Attendance",
    items: SOLUTIONS.filter((solution) => solution.category === "workforce"),
  },
  {
    id: "security",
    label: "QR code checkpoint scan · Visitor management · Vehicle management",
    items: SOLUTIONS.filter((solution) => solution.category === "security"),
  },
  {
    id: "incident",
    label: "Incident management",
    items: SOLUTIONS.filter((solution) => solution.id === "command-centre"),
  },
  {
    id: "cctv",
    label: "CCTV AI solutions",
    items: SOLUTIONS.filter((solution) => solution.category === "cctv"),
  },
  {
    id: "operations",
    label: "Smart Patrol Industry Suite",
    items: SOLUTIONS.filter(
      (solution) => solution.category === "operations" && solution.id !== "command-centre",
    ),
  },
  {
    id: "custom",
    label: "Smart Patrol Custom Build",
    items: SOLUTIONS.filter((solution) => solution.category === "custom"),
  },
];

export default function AboutPage() {
  return (
    <div className="pb-10">
      <section className="shell py-8">
        <div className="max-w-3xl">
          <p className="eyebrow">About</p>
          <h1 className="display mt-2 text-4xl font-extrabold sm:text-5xl">
            {site.company}
          </h1>
          <p className="mt-4 text-lg text-[var(--navy)]">
            {site.tagline}
          </p>
          <p className="mt-3 text-[var(--steel)]">
            We build AI-powered workforce and security products — starting with
            the Guards / {site.product} mobile platform for QR checkpoint
            scanning, guard tour patrolling, and geofence face biometric
            attendance — plus the full catalog of {SOLUTIONS.length} CloudGen
            solutions, including CCTV AI surveillance, for organizations across
            Madurai and India.
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            [
              "Product",
              `${site.appName} / ${site.product}`,
              "Attendance, QR code checkpoint scan, visitor management, vehicle management and incident management.",
            ],
            [
              "Catalog",
              `${SOLUTIONS.length} solutions`,
              "Modular packages plus Vision AI, CCTV AI surveillance, Industry Suite and Custom Build quotes.",
            ],
            [
              "Support",
              "Always on",
              "Demo, onboarding and incident management support.",
            ],
          ].map(([eyebrow, title, body]) => (
            <article key={title} className="card-panel p-6">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--teal)]">
                {eyebrow}
              </p>
              <h2 className="mt-2 text-xl font-bold">{title}</h2>
              <p className="mt-2 text-sm text-[var(--steel)]">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="shell py-8">
        <SolutionsSummaryTable heading="Solutions summary" />
      </section>

      <section className="border-y border-[var(--line)] bg-[#f7fafc] py-8">
        <div className="shell">
          <p className="eyebrow">Product catalog · {SOLUTIONS.length} solutions</p>
          <h2 className="display mt-2 text-3xl font-extrabold">
            What CloudGen delivers
          </h2>
          <p className="mt-2 max-w-2xl text-[var(--steel)]">
            Every CloudGen offering maps to one of the {SOLUTIONS.length}{" "}
            SmartPatrol solutions — available as modular packages or custom quotes.
          </p>

          <div className="mt-6 space-y-6">
            {CATALOG_SECTIONS.map((category) => {
              const items = category.items;
              return (
                <div key={category.id}>
                  <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--teal-deep)]">
                    {category.label}
                  </h3>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((solution) => (
                      <article key={solution.id} className="card-panel p-5">
                        <p className="text-xs font-bold uppercase tracking-wide text-[var(--teal)]">
                          {solution.platform}
                        </p>
                        <h4 className="mt-2 font-bold text-[var(--ink)]">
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
                        </h4>
                        <p className="mt-2 text-sm text-[var(--steel)]">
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

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/solutions" className="btn-primary">
              View full product details
            </Link>
            <Link href="/pricing" className="btn-outline">
              See package pricing
            </Link>
          </div>
        </div>
      </section>

      <section className="shell py-8">
        <CctvAiSolutionsGrid heading="CCTV AI surveillance solutions" />
      </section>

      <section className="shell py-8">
        <div className="card-panel grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <h2 className="display text-3xl font-extrabold">Based in Madurai</h2>
            <p className="mt-3 text-[var(--steel)]">{site.address}</p>
            <p className="mt-2 text-sm text-[var(--navy)]">
              <a className="font-semibold text-[var(--teal-deep)]" href={site.phoneHref}>
                {site.phone}
              </a>
              {" · "}
              <WhatsAppLink className="font-semibold text-[var(--teal-deep)]">
                WhatsApp
              </WhatsAppLink>
              {" · "}
              <a
                className="font-semibold text-[var(--teal-deep)]"
                href={`mailto:${site.email}`}
              >
                {site.email}
              </a>
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link href="/contact" className="btn-primary">
              Contact us
            </Link>
            <Link href="/pricing" className="btn-outline">
              View pricing
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

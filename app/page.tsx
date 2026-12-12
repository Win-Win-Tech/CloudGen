import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CctvAiSolutionsGrid } from "@/components/CctvAiSolutionsGrid";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { HOME_FAQS } from "@/lib/homeSeo";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    absolute: `Guard Tour System & Face Attendance Software | ${site.product} by ${site.company}`,
  },
  description: site.description,
  keywords: [
    "guard tour system India",
    "QR checkpoint patrol software",
    "face biometric attendance software India",
    "visitor management system India",
    "vehicle entry exit software",
    "ANPR boom barrier India",
    "CCTV AI surveillance",
    "CCTV SOS alerts",
    "security guard management software India",
    "SmartPatrol",
    "CloudGen Technologies",
  ],
  alternates: {
    canonical: absoluteUrl("/"),
  },
  openGraph: {
    title: `Guard Tour System & Face Attendance | ${site.product}`,
    description: site.description,
    url: absoluteUrl("/"),
    type: "website",
    locale: "en_IN",
    siteName: site.company,
  },
  twitter: {
    card: "summary_large_image",
    title: `Guard Tour System & Face Attendance | ${site.product}`,
    description: site.description,
  },
};

const pillars = [
  {
    title: "Attendance",
    body: "Face biometric check-in so you know who is on duty — and when.",
    href: "/solutions/face-biometric-attendance",
  },
  {
    title: "Patrol checkpoints",
    body: "Guards scan QR points on route. Time and location are logged automatically.",
    href: "/solutions/qr-checkpoint-guard-tour",
  },
  {
    title: "QR Visitor Pass gate",
    body: "QR visitor passes (mobile app), host approval, and a clear entry trail.",
    href: "/solutions/visitor-management-system",
  },
  {
    title: "Vehicle gate (ANPR)",
    body: "CCTV ANPR → plate match → barrier open, overstay and SOS lists.",
    href: "/solutions/vehicle-management-system",
  },
] as const;

const reasons = [
  {
    title: "Proof of every round",
    body: "Patrol scans create a timestamped record you can audit anytime.",
  },
  {
    title: "One app for the field",
    body: "Guards use the Guards mobile app. Supervisors see live status on web.",
  },
  {
    title: "Tickets built in",
    body: "Complaints and site issues are tracked inside the same platform.",
  },
] as const;

const audiences = [
  { label: "Security agencies", href: "/industries" },
  { label: "Factories & plants", href: "/industries" },
  { label: "Apartments & societies", href: "/solutions/visitor-management-system" },
  { label: "Hospitals & campuses", href: "/industries" },
] as const;

export default function HomePage() {
  return (
    <>
      <section className="border-b border-[var(--line)] bg-[linear-gradient(125deg,#0d1c2e_0%,#14364a_45%,#0c5c66_100%)] text-white">
        <div className="shell grid gap-6 py-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-10">
          <div className="home-fade max-w-2xl">
            <p className="display text-xs font-bold uppercase tracking-[0.18em] text-[#9be7ee] sm:text-sm">
              {site.company}
            </p>
            <h1 className="display mt-2 text-4xl font-extrabold uppercase leading-none sm:text-5xl">
              {site.product}
            </h1>
            <p className="mt-3 max-w-xl text-lg font-medium leading-snug text-white/90">
              Guard tour system and security operations software for attendance,
              patrols, visitors, ANPR vehicle gates and CCTV AI surveillance.
            </p>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/70">
              Built in India for security firms and site teams worldwide who need
              clear proof of work — not another cluttered dashboard.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/demo" className="btn-primary">
                Book a demo
              </Link>
              <Link
                href="/pricing"
                className="btn border border-white/35 bg-transparent text-white hover:bg-white/10"
              >
                See pricing
              </Link>
              <Link href="/about" className="btn border border-white/35 bg-transparent text-white hover:bg-white/10">
                About Us
              </Link>
            </div>
          </div>
          <div className="hidden rounded-xl border border-white/15 bg-white/10 p-4 lg:block">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9be7ee]">
              Start here
            </p>
            <ul className="mt-3 divide-y divide-white/10">
              {pillars.map((item) => (
                <li key={item.title}>
                  <Link href={item.href} className="block py-2.5 hover:text-[#9be7ee]">
                    <span className="block text-sm font-semibold">{item.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-white/70">
                      {item.body}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="shell py-8 sm:py-10">
        <SolutionsSummaryTable
          heading="CCTV AI surveillance solutions"
          intro="Each camera solution detects a site event and triggers an SOS alert. Open a row for the full solution."
          scope="cctv"
        />
      </section>

      <section className="border-y border-[var(--line)] bg-white/70 py-8 sm:py-10">
        <div className="shell">
          <SolutionsSummaryTable
            heading="All SmartPatrol solutions"
            intro="Attendance, patrol, visitors, vehicle gates, Vision AI and CCTV AI surveillance, listed for a quick comparison."
          />
        </div>
      </section>

      <section className="shell py-8 sm:py-10">
        <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="eyebrow">What it is</p>
            <h2 className="display mt-1 text-2xl font-extrabold sm:text-3xl">
              One platform for site security work
            </h2>
          </div>
          <p className="text-base leading-relaxed text-[var(--steel)]">
            SmartPatrol is a guard tour and workforce security platform from{" "}
            {site.company}. It digitizes face biometric attendance, QR checkpoint
            patrols, visitor management and vehicle ANPR (CCTV or mobile) with
            boom-barrier control, overstay and SOS lists, and CCTV AI surveillance
            that raises SOS alerts — so supervisors get a live picture of the site
            without spreadsheets or paper registers.
          </p>
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-white/70 py-8 sm:py-10">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-2xl">
              <p className="eyebrow">Core modules</p>
              <h2 className="display mt-1 text-2xl font-extrabold sm:text-3xl">
                Four things SmartPatrol does
              </h2>
              <p className="mt-1 text-sm text-[var(--steel)]">
                Start with one module or run them together. Ticket tracking is included.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/solutions" className="btn-outline">
                View full product list
              </Link>
              <Link href="/blog" className="btn-outline">
                Read guides
              </Link>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {pillars.map((item, index) => (
              <Link
                key={item.title}
                href={item.href}
                className="group home-rise card-panel block p-4 transition hover:border-[var(--teal)]"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <h3 className="display text-base font-bold text-[var(--ink)] group-hover:text-[var(--teal-deep)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--steel)]">{item.body}</p>
                <span className="mt-2 inline-block text-sm font-semibold text-[var(--teal-deep)]">
                  Learn more →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-8 sm:py-10">
        <CctvAiSolutionsGrid
          compact
          heading="CCTV AI surveillance for every site event"
          intro="People incidents, occupancy, vehicle speed and count, plate extract, table cleanliness and waiter response — each solution watches the camera feed and triggers SOS alerts."
        />
      </section>

      <section className="border-y border-[var(--line)] bg-white/70 py-8 sm:py-10">
        <div className="shell grid gap-6 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Who it is for</p>
            <h2 className="display mt-1 text-2xl font-extrabold">
              Built for security and site operations teams
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--steel)]">
              From Madurai-based agencies to multi-site plants across India — and
              customers abroad — SmartPatrol fits teams that need auditable guard
              presence and gate control.
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-[var(--navy)]">
              {audiences.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="border-b border-[var(--line)] pb-0.5 hover:border-[var(--teal)] hover:text-[var(--teal-deep)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow">Why teams choose it</p>
            <h2 className="display mt-1 text-2xl font-extrabold">
              Clear records. Less guesswork.
            </h2>
            <div className="mt-3 grid gap-3">
              {reasons.map((item) => (
                <div key={item.title} className="rounded-lg border border-[var(--line)] bg-white px-4 py-3">
                  <h3 className="display text-sm font-bold">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--steel)]">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="shell py-8 sm:py-10">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow">FAQ</p>
          <h2 className="display mt-1 text-2xl font-extrabold sm:text-3xl">
            Common questions about SmartPatrol
          </h2>
          <div className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {HOME_FAQS.map((item) => (
              <details key={item.question} className="group py-3">
                <summary className="cursor-pointer list-none text-sm font-semibold text-[var(--ink)] marker:content-none [&::-webkit-details-marker]:hidden sm:text-base">
                  <span className="flex items-start justify-between gap-4">
                    <span>{item.question}</span>
                    <span className="text-[var(--teal-deep)] transition group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-2 pr-8 text-sm leading-relaxed text-[var(--steel)]">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--line)] bg-[linear-gradient(180deg,#f4f7fb_0%,#ffffff_100%)] py-8 sm:py-10">
        <div className="shell grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <p className="eyebrow">Next step</p>
            <h2 className="display mt-1 text-2xl font-extrabold sm:text-3xl">
              See SmartPatrol on your site type
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--steel)]">
              Book a short demo with CloudGen, or check package pricing first. We
              will match Attendance, Checkpoint, Visitor, Vehicle or CCTV AI
              surveillance to how you operate today.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/demo" className="btn-primary">
                Book a demo
              </Link>
              <Link href="/pricing" className="btn-dark">
                View pricing
              </Link>
              <Link href="/contact" className="btn-outline">
                Contact sales
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-xl border border-[var(--line)] bg-white p-4">
            <Image
              src={site.logo}
              alt={`${site.product} logo — guard tour and attendance software`}
              width={48}
              height={48}
              className="h-12 w-12 object-contain"
            />
            <div>
              <p className="display text-lg font-extrabold">{site.product}</p>
              <p className="text-sm text-[var(--steel)]">
                {site.appName} app · Android · {site.appRequires}
              </p>
              <a
                href={site.playStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block text-sm font-semibold text-[var(--teal-deep)] hover:underline"
              >
                Get it on Google Play
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

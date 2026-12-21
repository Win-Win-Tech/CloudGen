import type { Metadata } from "next";
import Link from "next/link";
import { ensureTodaysDailyBlog, getAllBlogPosts } from "@/lib/dailyBlog";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Guides & SEO resources",
  description: `Practical guides on guard tour, face attendance, visitors and vehicle ANPR / boom barriers from ${site.company} — for buyers across India, APAC, EMEA and the US. New solution guides publish automatically every day.`,
  alternates: { canonical: absoluteUrl("/blog") },
};

export default async function BlogIndexPage() {
  await ensureTodaysDailyBlog().catch(() => undefined);
  const posts = await getAllBlogPosts();

  return (
    <div className="pb-10">
      <section className="border-b border-[var(--line)] bg-white py-8">
        <div className="shell max-w-3xl">
          <p className="eyebrow">Resources</p>
          <h1 className="display mt-2 text-4xl font-extrabold sm:text-5xl">
            SmartPatrol guides
          </h1>
          <p className="mt-4 text-lg text-[var(--steel)]">
            Field-focused articles on QR patrol, attendance, visitor/vehicle gates
            and Vision AI — written for security and facility buyers across India,
            APAC, EMEA and US countries. A new auto guide publishes daily by
            solution and country. Browse every market on{" "}
            <Link href="/regions" className="font-semibold text-[var(--teal-deep)]">
              Regions
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="shell py-8">
        <SolutionsSummaryTable heading="Solutions summary" />
      </section>

      <section className="shell py-8">
        <div className="grid gap-5 md:grid-cols-2">
          {posts.map((post) => (
            <article
              key={post.slug}
              className="rounded-xl border border-[var(--line)] bg-white p-6 shadow-[0_10px_30px_rgba(26,31,44,0.04)]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--steel)]">
                {post.date} · {post.readingMinutes} min read
                {post.slug.startsWith("daily-") ? " · Daily" : ""}
              </p>
              <h2 className="display mt-2 text-xl font-extrabold">
                <Link
                  href={`/blog/${post.slug}`}
                  className="hover:text-[var(--teal-deep)]"
                >
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm text-[var(--steel)]">{post.description}</p>
              <Link
                href={`/blog/${post.slug}`}
                className="mt-4 inline-flex text-sm font-bold text-[var(--teal-deep)]"
              >
                Read guide →
              </Link>
            </article>
          ))}
        </div>

        <div className="mt-8 max-w-2xl rounded-xl border border-[var(--line)] bg-[#f7fafc] p-6">
          <h2 className="display text-xl font-extrabold">Product landing pages</h2>
          <p className="mt-2 text-sm text-[var(--steel)]">
            Prefer a direct product overview? Jump to attendance, QR code
            checkpoint scan, visitor management, vehicle management, incident
            management, then CCTV AI solutions.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
            <Link href="/solutions/face-biometric-attendance" className="text-[var(--teal-deep)]">
              Attendance
            </Link>
            <Link href="/solutions/qr-checkpoint-guard-tour" className="text-[var(--teal-deep)]">
              QR code checkpoint scan
            </Link>
            <Link href="/solutions/visitor-management-system" className="text-[var(--teal-deep)]">
              Visitor management
            </Link>
            <Link href="/solutions/vehicle-management-system" className="text-[var(--teal-deep)]">
              Vehicle management
            </Link>
            <Link href="/app" className="text-[var(--teal-deep)]">
              Incident management
            </Link>
            <Link href="/campaigns/cctv-ai/people-incident-sos" className="text-[var(--teal-deep)]">
              People incident SOS
            </Link>
            <Link href="/campaigns/cctv-ai/people-demographics-sos" className="text-[var(--teal-deep)]">
              People count SOS
            </Link>
            <Link href="/campaigns/cctv-ai/vehicle-overspeed-sos" className="text-[var(--teal-deep)]">
              Vehicle overspeed SOS
            </Link>
            <Link href="/campaigns/cctv-ai/anpr-extract-sos" className="text-[var(--teal-deep)]">
              ANPR extract SOS
            </Link>
            <Link href="/campaigns/cctv-ai/vehicle-count-sos" className="text-[var(--teal-deep)]">
              Vehicle count SOS
            </Link>
            <Link href="/campaigns/cctv-ai/table-cleanliness-sos" className="text-[var(--teal-deep)]">
              Table cleanliness SOS
            </Link>
            <Link href="/campaigns/cctv-ai/waiter-response-sos" className="text-[var(--teal-deep)]">
              Waiter response SOS
            </Link>
            <Link href="/solutions/vision-ai-cctv" className="text-[var(--teal-deep)]">
              Vision AI
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

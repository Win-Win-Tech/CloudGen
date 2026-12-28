import type { Metadata } from "next";
import Link from "next/link";
import { BlogCard } from "@/components/BlogCard";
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

const PAGE_SIZE = 24;
const FIRST_PAGE = 22;

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await ensureTodaysDailyBlog(new Date(), { fallbackAfterHourIst: 11, source: "blog-page" }).catch(
    () => undefined,
  );
  const all = await getAllBlogPosts();
  const pages = all.length <= FIRST_PAGE ? 1 : 1 + Math.ceil((all.length - FIRST_PAGE) / PAGE_SIZE);
  const requested = Number((await searchParams).page) || 1;
  const page = Math.min(Math.max(1, Math.floor(requested)), pages);
  const start = page === 1 ? 0 : FIRST_PAGE + (page - 2) * PAGE_SIZE;
  const posts = all.slice(start, start + (page === 1 ? FIRST_PAGE : PAGE_SIZE));

  return (
    <div className="pb-10">
      <section className="border-b border-[var(--line)] bg-white py-8">
        <div className="shell max-w-3xl">
          <p className="eyebrow">Resources</p>
          <h1 className="display mt-2 text-4xl font-extrabold sm:text-5xl">
            SmartPatrol guides
          </h1>
          <p className="mt-4 text-lg text-[var(--steel)]">
            Practical articles on attendance, QR patrol, visitor and vehicle
            management, incident tracking and CCTV AI. New guides publish daily
            for security and facility teams across APAC, EMEA, the US and
            Canada. Browse every market on{" "}
            <Link href="/regions" className="font-semibold text-[var(--teal-deep)]">
              Regions
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="shell py-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => (
            <BlogCard key={post.slug} post={post} featured={page === 1 && i === 0} />
          ))}
        </div>

        {pages > 1 ? (
          <nav aria-label="Blog pages" className="mt-8 flex items-center justify-center gap-4 text-sm font-semibold">
            {page > 1 ? (
              <Link href={page === 2 ? "/blog" : `/blog?page=${page - 1}`} className="btn-outline">
                ← Newer
              </Link>
            ) : null}
            <span className="text-[var(--steel)]">
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Link href={`/blog?page=${page + 1}`} className="btn-outline">
                Older →
              </Link>
            ) : null}
          </nav>
        ) : null}

        <div className="mt-10">
          <SolutionsSummaryTable heading="Solutions summary" />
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

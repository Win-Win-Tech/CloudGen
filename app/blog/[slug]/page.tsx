import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BlogArticleBody, BlogArticleHeader, BlogSolutionCallout } from "@/components/BlogArticle";
import { BlogCard } from "@/components/BlogCard";
import { QrPatrolFlowchart } from "@/components/QrPatrolFlowchart";
import { VehicleAnprVideo } from "@/components/VehicleAnprVideo";
import { VisitorFlowchart } from "@/components/VisitorFlowchart";
import { isQrPatrolBlogPost } from "@/lib/qrPatrolFlow";
import { isVehicleManagementBlogPost } from "@/lib/vehicleAnprVideo";
import { isVisitorManagementBlogPost } from "@/lib/visitorFlow";
import { ShareButtons } from "@/components/ShareButtons";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import { SeoCtaBand, SeoFaq } from "@/components/SeoPageShell";
import { blogImageFor, blogLabels } from "@/lib/blogPipeline/presentation";
import { BLOG_SOLUTIONS } from "@/lib/blogPipeline/solutions";
import { getAllBlogPosts, getBlogPostMerged, legacyBlogRedirect } from "@/lib/dailyBlog";
import { absoluteUrl, BLOG_POSTS, getProductPillar } from "@/lib/seo";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";
export const dynamicParams = true;

export async function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostMerged(slug);
  if (!post) return {};

  const url = absoluteUrl(`/blog/${post.slug}`);
  const image = blogImageFor(post);
  const imageUrl = absoluteUrl(image.src);
  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.description,
      url,
      type: "article",
      publishedTime: post.date,
      siteName: site.company,
      images: [{ url: imageUrl, width: 1600, height: 900, alt: image.alt }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [imageUrl],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPostMerged(slug);
  if (!post) {
    const target = await legacyBlogRedirect(slug);
    if (target) redirect(target);
    notFound();
  }

  const pageUrl = absoluteUrl(`/blog/${post.slug}`);
  const image = blogImageFor(post);
  const { solution, market } = blogLabels(post);
  const faqs = post.editorial?.faqs ?? [];
  const related = post.relatedSlugs
    .map((s) => getProductPillar(s))
    .filter(Boolean);
  const others = (await getAllBlogPosts())
    .filter((p) => p.slug !== post.slug)
    .sort((a, b) => Number(Boolean(b.editorial)) - Number(Boolean(a.editorial)));
  const sameSolution = others.filter((p) => blogLabels(p).solution?.id === solution?.id);
  const more = [...sameSolution.slice(0, 2), ...others]
    .filter((p, i, arr) => arr.findIndex((x) => x.slug === p.slug) === i)
    .slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        image: [absoluteUrl(image.src)],
        datePublished: post.date,
        dateModified: post.date,
        author: { "@type": "Organization", name: site.company, url: site.url },
        publisher: {
          "@type": "Organization",
          name: site.company,
          url: site.url,
        },
        mainEntityOfPage: pageUrl,
        keywords: post.keywords.join(", "),
      },
      ...(faqs.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ]
        : []),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          {
            "@type": "ListItem",
            position: 2,
            name: "Guides",
            item: absoluteUrl("/blog"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="pb-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article>
        <BlogArticleHeader post={post} />

        <div className="shell max-w-3xl py-10">
          <BlogArticleBody post={post} />
          <SeoFaq faqs={faqs} />
          <BlogSolutionCallout post={post} />
        </div>

        {isQrPatrolBlogPost(post) ? <QrPatrolFlowchart /> : null}

        {isVisitorManagementBlogPost(post) ? <VisitorFlowchart /> : null}

        {isVehicleManagementBlogPost(post) ? <VehicleAnprVideo /> : null}

        <div className="shell max-w-3xl pb-10">

          <div className="mt-8">
            <ShareButtons url={pageUrl} title={post.title} />
          </div>

          {related.length ? (
            <aside className="mt-8 rounded-xl border border-[var(--line)] bg-[#f7fafc] p-5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--steel)]">
                Related products
              </p>
              <ul className="mt-3 space-y-2">
                {related.map((pillar) =>
                  pillar ? (
                    <li key={pillar.slug}>
                      <Link
                        href={market ? `/solutions/${pillar.slug}/${market.slug}` : `/solutions/${pillar.slug}`}
                        className="font-semibold text-[var(--teal-deep)]"
                      >
                        {market
                          ? `${BLOG_SOLUTIONS.find((s) => s.relatedSlugs[0] === pillar.slug)?.label ?? pillar.title} in ${market.place}`
                          : pillar.title}
                      </Link>
                    </li>
                  ) : null,
                )}
              </ul>
            </aside>
          ) : null}

          <p className="mt-8 text-sm text-[var(--steel)]">
            <Link href="/blog" className="font-semibold text-[var(--teal-deep)]">
              ← All guides
            </Link>
          </p>
        </div>
      </article>

      {more.length ? (
        <section className="shell border-t border-[var(--line)] py-10">
          <h2 className="display text-2xl font-extrabold">More from the SmartPatrol blog</h2>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((p) => (
              <BlogCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="shell max-w-3xl pb-8">
        <SolutionsSummaryTable heading="Solutions summary" />
      </section>

      <SeoCtaBand
        title={
          solution && market
            ? `Ready to try ${solution.phrase} in ${market.place}?`
            : "Ready to digitize patrol, attendance or gates?"
        }
        body={`See SmartPatrol packages or talk to ${site.company} about your site.`}
      />
    </div>
  );
}

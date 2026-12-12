import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CctvAiSolutionsGrid } from "@/components/CctvAiSolutionsGrid";
import { SolutionsSummaryTable, solutionCountryPath } from "@/components/SolutionsSummaryTable";
import {
  SeoCtaBand,
  SeoFaq,
  SeoHero,
  SeoSections,
} from "@/components/SeoPageShell";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCampaignPath,
  cctvAiPosterPath,
  cctvAiVideoPath,
} from "@/lib/cctvAiCampaigns";
import {
  absoluteUrl,
  getProductPillar,
  PRODUCT_PILLARS,
} from "@/lib/seo";
import { site } from "@/lib/site";
import { SEO_COUNTRIES } from "@/lib/seoCountries";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PRODUCT_PILLARS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pillar = getProductPillar(slug);
  if (!pillar) return {};

  const url = absoluteUrl(`/solutions/${pillar.slug}`);
  return {
    title: pillar.title,
    description: pillar.description,
    keywords: pillar.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: pillar.title,
      description: pillar.description,
      url,
      type: "article",
      siteName: site.company,
    },
  };
}

export default async function ProductPillarPage({ params }: Props) {
  const { slug } = await params;
  const pillar = getProductPillar(slug);
  if (!pillar) notFound();

  const pageUrl = absoluteUrl(`/solutions/${pillar.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: pillar.title,
        description: pillar.description,
        url: pageUrl,
        isPartOf: { "@type": "WebSite", name: site.company, url: site.url },
      },
      {
        "@type": "FAQPage",
        mainEntity: pillar.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          {
            "@type": "ListItem",
            position: 2,
            name: "Product",
            item: absoluteUrl("/solutions"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: pillar.title,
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SeoHero
        eyebrow="SmartPatrol product"
        title={pillar.h1}
        description={pillar.description}
        actions={
          <>
            <Link href={pillar.packageHref} className="btn-primary">
              {pillar.packageHref === "/contact" ? "Request a quote" : "See pricing"}
            </Link>
            <Link href="/demo" className="btn-outline">
              Book a demo
            </Link>
          </>
        }
      />

      <section className="shell py-8">
        <ul className="grid gap-3 sm:grid-cols-3">
          {pillar.highlights.map((item) => (
            <li
              key={item}
              className="rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--navy)]"
            >
              {item}
            </li>
          ))}
        </ul>
      </section>

      {pillar.slug === "visitor-management-system" ? (
        <section className="shell pb-10">
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--ink)] shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#d4af55]">
                  Campaign video
                </p>
                <h2 className="mt-1 text-lg font-bold text-white">
                  Visitor Management System — SmartPatrol
                </h2>
              </div>
              <Link
                href="/campaigns/visitor-management"
                className="text-sm font-semibold text-[var(--teal)] hover:underline"
              >
                Open campaign page
              </Link>
            </div>
            <video
              className="aspect-video w-full bg-black"
              controls
              playsInline
              preload="metadata"
              poster="/campaigns/visitor-management-animated-vo-poster.jpg"
              aria-label="Animated Visitor Management System campaign with voice-over"
            >
              <source
                src="/campaigns/visitor-management-animated-vo.mp4"
                type="video/mp4"
              />
            </video>
          </div>
        </section>
      ) : null}

      {pillar.slug === "face-biometric-attendance" ? (
        <section className="shell pb-10">
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--ink)] shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#d4af55]">
                  Campaign video
                </p>
                <h2 className="mt-1 text-lg font-bold text-white">
                  Face Biometric Attendance — SmartPatrol
                </h2>
              </div>
              <Link
                href="/campaigns/face-biometric-attendance"
                className="text-sm font-semibold text-[var(--teal)] hover:underline"
              >
                Open campaign page
              </Link>
            </div>
            <video
              className="aspect-video w-full bg-black"
              controls
              playsInline
              preload="metadata"
              poster="/campaigns/face-biometric-attendance-campaign-poster.jpg"
              aria-label="Face biometric attendance campaign video with voice-over"
            >
              <source
                src="/campaigns/face-biometric-attendance-campaign.mp4"
                type="video/mp4"
              />
            </video>
          </div>
        </section>
      ) : null}

      {pillar.slug === "qr-checkpoint-guard-tour" ? (
        <section className="shell pb-10">
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--ink)] shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#d4af55]">
                  Campaign video
                </p>
                <h2 className="mt-1 text-lg font-bold text-white">
                  QR Checkpoint Patrol — SmartPatrol
                </h2>
              </div>
              <Link
                href="/campaigns/qr-checkpoint-patrol"
                className="text-sm font-semibold text-[var(--teal)] hover:underline"
              >
                Open campaign page
              </Link>
            </div>
            <video
              className="aspect-video w-full bg-black"
              controls
              playsInline
              preload="metadata"
              poster="/campaigns/qr-checkpoint-patrol-campaign-poster.jpg"
              aria-label="QR checkpoint patrol campaign video with voice-over"
            >
              <source
                src="/campaigns/qr-checkpoint-patrol-campaign.mp4"
                type="video/mp4"
              />
            </video>
          </div>
        </section>
      ) : null}

      {pillar.slug === "vehicle-management-system" ? (
        <section className="shell pb-10">
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--ink)] shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#d4af55]">
                  Campaign video
                </p>
                <h2 className="mt-1 text-lg font-bold text-white">
                  CCTV ANPR + Boom Barrier — SmartPatrol
                </h2>
              </div>
              <Link
                href="/campaigns/anpr-boom-barrier"
                className="text-sm font-semibold text-[var(--teal)] hover:underline"
              >
                Open campaign page
              </Link>
            </div>
            <video
              className="aspect-video w-full bg-black"
              controls
              playsInline
              preload="metadata"
              poster="/campaigns/anpr-boom-barrier-campaign-poster.jpg"
              aria-label="CCTV ANPR boom barrier campaign video with voice-over"
            >
              <source
                src="/campaigns/anpr-boom-barrier-campaign.mp4"
                type="video/mp4"
              />
            </video>
          </div>
        </section>
      ) : null}

      {pillar.slug === "vision-ai-cctv" ? (
        <section className="shell pb-10">
          <CctvAiSolutionsGrid heading="CCTV AI surveillance solutions" />
        </section>
      ) : null}

      {pillar.slug === "vision-ai-cctv" ? (
        <section className="shell pb-10">
          <h2 className="display text-2xl font-extrabold">
            CCTV AI surveillance campaigns
          </h2>
          <ul className="mt-4 grid gap-6 md:grid-cols-2">
            {CCTV_AI_CAMPAIGNS.map((campaign) => (
              <li
                key={campaign.slug}
                className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--ink)]"
              >
                <video
                  className="aspect-video w-full bg-black"
                  controls
                  playsInline
                  preload="metadata"
                  poster={cctvAiPosterPath(campaign.slug)}
                  aria-label={`${campaign.shortTitle} campaign video with voice-over`}
                >
                  <source src={cctvAiVideoPath(campaign.slug)} type="video/mp4" />
                </video>
                <div className="px-4 py-3">
                  <Link
                    href={cctvAiCampaignPath(campaign.slug)}
                    className="font-semibold text-[var(--teal)] hover:underline"
                  >
                    {campaign.flow}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="shell py-8">
        <SolutionsSummaryTable
          heading="Solutions summary"
          intro="Compare this solution with the rest of the SmartPatrol list."
        />
        <h2 className="display mt-6 text-xl font-extrabold">
          {pillar.title} across APAC, EMEA and the US
        </h2>
        <p className="mt-1 text-sm text-[var(--steel)]">
          Country pages cover local search for this solution.
        </p>
        <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-sm font-semibold">
          {SEO_COUNTRIES.map((country) => (
            <li key={country.slug}>
              <Link
                href={solutionCountryPath(pillar.slug, country.slug)}
                className="text-[var(--teal-deep)] hover:underline"
              >
                {country.shortName}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="shell max-w-3xl pb-4">
        <SeoSections sections={pillar.sections} />
        <SeoFaq faqs={pillar.faqs} />
        <p className="mt-6 text-sm text-[var(--steel)]">
          Explore the full catalog on{" "}
          <Link href="/solutions" className="font-semibold text-[var(--teal-deep)]">
            Product
          </Link>{" "}
          or read the{" "}
          <Link href="/blog" className="font-semibold text-[var(--teal-deep)]">
            SmartPatrol guides
          </Link>
          .
        </p>
      </section>

      <SeoCtaBand
        title={`Talk to ${site.company} about ${pillar.title}`}
        body="Tell us your site type — factory, society, campus or multi-site agency — and we will map the right Smart Patrol stack."
      />
    </div>
  );
}

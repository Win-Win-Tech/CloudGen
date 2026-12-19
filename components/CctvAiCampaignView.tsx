import Link from "next/link";
import { CountryIndexCopy } from "@/components/CountryIndexCopy";
import { countryCctvFaqs } from "@/lib/countryLocalCopy";
import { SolutionsSummaryTable } from "@/components/SolutionsSummaryTable";
import {
  CCTV_AI_CAMPAIGNS,
  CCTV_AI_VIDEO_DURATION,
  cctvAiCampaignDescription,
  cctvAiCampaignPath,
  cctvAiCampaignTitle,
  cctvAiCountryPath,
  cctvAiPosterPath,
  cctvAiVideoPath,
  type CctvAiCampaign,
} from "@/lib/cctvAiCampaigns";
import { absoluteUrl } from "@/lib/seo";
import {
  regionLabel,
  SEO_COUNTRIES,
  type SeoCountry,
} from "@/lib/seoCountries";
import { site } from "@/lib/site";

export function CctvAiCampaignView({
  campaign,
  country,
}: {
  campaign: CctvAiCampaign;
  country?: SeoCountry;
}) {
  const pagePath = country
    ? cctvAiCountryPath(campaign.slug, country.slug)
    : cctvAiCampaignPath(campaign.slug);
  const pageUrl = absoluteUrl(pagePath);
  const title = cctvAiCampaignTitle(campaign, country);
  const description = cctvAiCampaignDescription(campaign, country);
  const nearby = country
    ? SEO_COUNTRIES.filter(
        (c) => c.region === country.region && c.slug !== country.slug,
      ).slice(0, 8)
    : [];
  const faqs = country ? countryCctvFaqs(country, campaign.faqs) : campaign.faqs;

  const videoPath = cctvAiVideoPath(campaign.slug);
  const posterPath = cctvAiPosterPath(campaign.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoObject",
        name: `${campaign.shortTitle} — Campaign`,
        description: campaign.summary,
        thumbnailUrl: absoluteUrl(posterPath),
        contentUrl: absoluteUrl(videoPath),
        embedUrl: pageUrl,
        uploadDate: "2026-12-12",
        duration: CCTV_AI_VIDEO_DURATION[campaign.slug] ?? "PT40S",
        publisher: {
          "@type": "Organization",
          name: site.company,
          logo: absoluteUrl(site.logo),
        },
      },
      {
        "@type": "WebPage",
        name: title,
        description,
        url: pageUrl,
        about: country
          ? { "@type": "Country", name: country.name }
          : { "@type": "Thing", name: "CCTV AI Surveillance" },
        isPartOf: { "@type": "WebSite", name: site.company, url: site.url },
      },
      {
        "@type": "Service",
        name: campaign.title,
        description: campaign.summary,
        provider: { "@type": "Organization", name: site.company, url: site.url },
        areaServed: country ? country.name : ["India", "APAC", "EMEA", "US"],
        serviceType: "CCTV AI surveillance with SOS alerts",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          {
            "@type": "ListItem",
            position: 2,
            name: "Campaigns",
            item: absoluteUrl("/campaigns"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "CCTV AI Surveillance",
            item: absoluteUrl("/campaigns/cctv-ai"),
          },
          {
            "@type": "ListItem",
            position: 4,
            name: campaign.shortTitle,
            item: absoluteUrl(cctvAiCampaignPath(campaign.slug)),
          },
          ...(country
            ? [
                {
                  "@type": "ListItem",
                  position: 5,
                  name: country.name,
                  item: pageUrl,
                },
              ]
            : []),
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
    ],
  };

  return (
    <div className="pb-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="border-b border-[var(--line)] bg-[linear-gradient(160deg,#0b1f36_0%,#123552_48%,#0d2a40_100%)] text-white">
        <div className="shell grid gap-6 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d4af55]">
              Campaign · CCTV AI Surveillance
              {country
                ? ` · ${regionLabel(country.region)} · ${country.shortName}`
                : " · APAC, EMEA & US"}
            </p>
            <h1 className="display mt-3 text-4xl font-extrabold leading-tight md:text-5xl">
              {country
                ? `${campaign.shortTitle} in ${country.name}`
                : campaign.title}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80">
              {country
                ? `${campaign.summary} Built for ${country.hubs.slice(0, 3).join(", ")} and sites across ${country.name}.`
                : campaign.summary}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/demo" className="btn-primary">
                Book a demo
              </Link>
              <Link
                href="/solutions/vision-ai-cctv"
                className="btn-outline border-white/30 text-white hover:bg-white/10"
              >
                Vision AI details
              </Link>
              <a
                href={videoPath}
                download
                className="btn-outline border-white/30 text-white hover:bg-white/10"
              >
                Download MP4
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
            <video
              className="aspect-video w-full"
              controls
              playsInline
              preload="metadata"
              poster={posterPath}
              aria-label={`${campaign.shortTitle} campaign video with voice-over`}
            >
              <source src={videoPath} type="video/mp4" />
            </video>
            <p className="bg-white/5 px-4 py-3 text-sm text-white/80">
              {campaign.flow}
            </p>
          </div>
        </div>
      </section>

      {country ? (
        <CountryIndexCopy country={country} topic={campaign.shortTitle} />
      ) : null}

      {country ? (
        <section className="shell py-8">
          <h2 className="display text-2xl font-extrabold">
            Other camera alerts for {country.shortName}
          </h2>
          <p className="mt-2 text-sm text-[var(--steel)]">
            After the {country.hubs[0] || country.name} SOS test, {country.name}{" "}
            sites usually add the next camera rule.
          </p>
        </section>
      ) : (
        <section className="shell py-8">
          <SolutionsSummaryTable
            heading="CCTV AI surveillance solutions"
            intro="Compare the camera solutions. Each one triggers SOS alerts."
            scope="cctv"
          />
        </section>
      )}

      <section className="shell py-8">
        <h2 className="display text-3xl font-extrabold text-[var(--ink)]">
          How the SOS flow works
        </h2>
        <p className="mt-2 max-w-2xl text-[var(--steel)]">
          {country
            ? `${campaign.audience}. In ${country.name}, the first SOS test is usually a live camera in ${country.hubs[0] || country.name}.`
            : `${campaign.audience}.`}
        </p>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {campaign.steps.map((step, index) => (
            <li key={step.title} className="border-t border-[var(--line)] pt-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--teal-deep)]">
                Step {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-2 text-lg font-bold text-[var(--ink)]">
                {step.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--steel)]">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="shell pb-8">
        <h2 className="display text-3xl font-extrabold text-[var(--ink)]">
          What this campaign covers
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {campaign.features.map((item) => (
            <li
              key={item.title}
              className="rounded-xl border border-[var(--line)] bg-white px-4 py-4"
            >
              <h3 className="text-lg font-bold text-[var(--ink)]">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--steel)]">
                {item.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="shell pb-8">
        <h2 className="display text-2xl font-extrabold">Questions</h2>
        <div className="mt-5 space-y-4">
          {faqs.map((faq) => (
            <div key={faq.q}>
              <h3 className="font-bold text-[var(--ink)]">{faq.q}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--steel)]">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-[var(--line)] bg-[#f7fafc]">
        <div className="shell py-8">
          <h2 className="display text-2xl font-extrabold">
            {country
              ? `${campaign.shortTitle} across ${regionLabel(country.region)}`
              : "Country pages for APAC, EMEA and the US"}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--steel)]">
            {country
              ? `This page targets buyers in ${country.name}. Nearby markets:`
              : "Each market has a dedicated landing page for local search."}
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
            {(country ? nearby : SEO_COUNTRIES).map((c) => (
              <li key={c.slug}>
                <Link
                  href={cctvAiCountryPath(campaign.slug, c.slug)}
                  className="text-[var(--teal-deep)] hover:underline"
                >
                  {c.shortName}
                </Link>
              </li>
            ))}
            {country ? (
              <li>
                <Link href="/regions" className="text-[var(--teal-deep)]">
                  All regions →
                </Link>
              </li>
            ) : null}
          </ul>
        </div>
      </section>

      <section className="shell py-8">
        <h2 className="display text-2xl font-extrabold">
          Other CCTV AI surveillance campaigns
        </h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {CCTV_AI_CAMPAIGNS.filter((c) => c.slug !== campaign.slug).map((c) => (
            <li key={c.slug}>
              <Link
                href={
                  country
                    ? cctvAiCountryPath(c.slug, country.slug)
                    : cctvAiCampaignPath(c.slug)
                }
                className="font-semibold text-[var(--teal-deep)] hover:underline"
              >
                {c.flow}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-[var(--line)] bg-[#eef2f6]">
        <div className="shell grid gap-6 py-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h2 className="display text-2xl font-extrabold">{site.company}</h2>
            <p className="mt-2 text-sm text-[var(--steel)]">
              SmartPatrol | AI-Powered Smart Patrol Solutions
            </p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--navy)]">
              Mobile: {site.phone}
              <br />
              Email:{" "}
              <a
                href={`mailto:${site.email}`}
                className="font-semibold text-[var(--teal-deep)]"
              >
                {site.email}
              </a>
              <br />
              Website:{" "}
              <a
                href={site.companyUrl}
                className="font-semibold text-[var(--teal-deep)]"
              >
                {site.companyUrl}
              </a>
            </p>
          </div>
          <Link href="/demo" className="btn-primary">
            Book a free demo
          </Link>
        </div>
      </section>
    </div>
  );
}

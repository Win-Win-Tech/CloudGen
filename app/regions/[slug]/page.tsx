import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CountryIndexCopy } from "@/components/CountryIndexCopy";
import { CountryPricingTable } from "@/components/CountryPricingTable";
import {
  SeoCtaBand,
  SeoFaq,
  SeoHero,
  SeoSections,
} from "@/components/SeoPageShell";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCountryPath,
} from "@/lib/cctvAiCampaigns";
import {
  COUNTRY_SOLUTION_PHRASES,
  countryFaqs,
  countryKeywords,
  countryPageDescription,
  countryPageTitle,
  countrySections,
  getSeoCountry,
  regionLabel,
  SEO_COUNTRIES,
} from "@/lib/seoCountries";
import { absoluteUrl } from "@/lib/seo";
import { isUsStateMarket, regionHreflangLanguages } from "@/lib/seoHreflang";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SEO_COUNTRIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const country = getSeoCountry(slug);
  if (!country) return {};

  const url = absoluteUrl(`/regions/${country.slug}`);
  return {
    title: countryPageTitle(country),
    description: countryPageDescription(country),
    keywords: countryKeywords(country),
    alternates: {
      canonical: url,
      languages: isUsStateMarket(country.slug) ? undefined : regionHreflangLanguages(),
    },
    openGraph: {
      title: countryPageTitle(country),
      description: countryPageDescription(country),
      url,
      type: "website",
      locale: country.locales[0],
      alternateLocale: country.locales.slice(1),
      siteName: site.company,
    },
  };
}

export default async function CountryRegionPage({ params }: Props) {
  const { slug } = await params;
  const country = getSeoCountry(slug);
  if (!country) notFound();

  const pageUrl = absoluteUrl(`/regions/${country.slug}`);
  const keywords = countryKeywords(country);
  const siblings = SEO_COUNTRIES.filter(
    (c) => c.region === country.region && c.slug !== country.slug,
  ).slice(0, 8);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: countryPageTitle(country),
        description: countryPageDescription(country),
        url: pageUrl,
        isPartOf: { "@type": "WebSite", name: site.company, url: site.url },
        about: {
          "@type": "Country",
          name: country.name,
        },
        keywords: keywords.join(", "),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          {
            "@type": "ListItem",
            position: 2,
            name: "Regions",
            item: absoluteUrl("/regions"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: country.name,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: countryFaqs(country).map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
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
        eyebrow={`${regionLabel(country.region)} · ${country.currencyHint}`}
        title={`${site.product} in ${country.name}`}
        description={countryPageDescription(country)}
        actions={
          <>
            <Link href="/demo" className="btn-primary">
              Book a demo
            </Link>
            <Link href={`/pricing?country=${country.slug}`} className="btn-outline">
              View pricing
            </Link>
          </>
        }
      />

      <CountryIndexCopy
        country={country}
        topic={`${site.product} security operations`}
      />

      <section className="shell max-w-3xl py-8">
        <SeoSections sections={countrySections(country)} />

        <div className="mt-8">
          <CountryPricingTable countrySlug={country.slug} />
        </div>

        <div className="mt-8">
          <h2 className="display text-2xl font-extrabold">
            Solutions for {country.shortName}
          </h2>
          <ul className="mt-5 space-y-3">
            {COUNTRY_SOLUTION_PHRASES.map((sol) => (
              <li
                key={sol.id}
                className="rounded-xl border border-[var(--line)] bg-white px-4 py-3"
              >
                <Link
                  href={`/solutions/${sol.pillarSlug}/${country.slug}`}
                  className="font-semibold text-[var(--teal-deep)]"
                >
                  {sol.phrase} in {country.shortName}
                </Link>
                <p className="mt-1 text-sm text-[var(--steel)]">
                  <Link href={sol.campaignPath} className="underline-offset-2 hover:underline">
                    View solution
                  </Link>
                  {" · "}
                  <Link href={`/pricing?country=${country.slug}`} className="underline-offset-2 hover:underline">
                    Packages
                  </Link>
                </p>
              </li>
            ))}
            <li className="rounded-xl border border-[var(--line)] bg-white px-4 py-3">
              <Link href="/app" className="font-semibold text-[var(--teal-deep)]">
                Incident management in {country.shortName}
              </Link>
              <p className="mt-1 text-sm text-[var(--steel)]">
                <Link href="/app" className="underline-offset-2 hover:underline">
                  View solution
                </Link>
                {" · "}
                <Link href={`/pricing?country=${country.slug}`} className="underline-offset-2 hover:underline">
                  Packages
                </Link>
              </p>
            </li>
          </ul>
        </div>

        <div className="mt-8">
          <h2 className="display text-2xl font-extrabold">
            CCTV AI surveillance campaigns in {country.shortName}
          </h2>
          <ul className="mt-5 space-y-3">
            {CCTV_AI_CAMPAIGNS.map((campaign) => (
              <li
                key={campaign.slug}
                className="rounded-xl border border-[var(--line)] bg-white px-4 py-3"
              >
                <Link
                  href={cctvAiCountryPath(campaign.slug, country.slug)}
                  className="font-semibold text-[var(--teal-deep)]"
                >
                  {campaign.shortTitle} in {country.shortName}
                </Link>
                <p className="mt-1 text-sm text-[var(--steel)]">
                  {campaign.flow} First {country.shortName} camera usually covers{" "}
                  {country.hubs[0] || country.name}.
                </p>
              </li>
            ))}
          </ul>
        </div>

        <SeoFaq faqs={countryFaqs(country)} />

        {siblings.length ? (
          <aside className="mt-8 rounded-xl border border-[var(--line)] bg-[#f7fafc] p-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--steel)]">
              More {regionLabel(country.region)} markets
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
              {siblings.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/regions/${c.slug}`}
                    className="text-[var(--teal-deep)]"
                  >
                    {c.shortName}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/regions" className="text-[var(--teal-deep)]">
                  All regions →
                </Link>
              </li>
            </ul>
          </aside>
        ) : null}
      </section>

      <SeoCtaBand
        title={`Ready to digitize sites in ${country.shortName}?`}
        body={`Talk to ${site.company} about attendance, patrol, visitors or ANPR gates for ${country.name}.`}
      />
    </div>
  );
}

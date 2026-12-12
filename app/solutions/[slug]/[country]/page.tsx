import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SolutionsSummaryTable, solutionCountryPath } from "@/components/SolutionsSummaryTable";
import { absoluteUrl, getProductPillar, PRODUCT_PILLARS } from "@/lib/seo";
import {
  getSeoCountry,
  regionLabel,
  SEO_COUNTRIES,
} from "@/lib/seoCountries";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string; country: string }> };

export function generateStaticParams() {
  return PRODUCT_PILLARS.flatMap((pillar) =>
    SEO_COUNTRIES.map((country) => ({
      slug: pillar.slug,
      country: country.slug,
    })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, country: countrySlug } = await params;
  const pillar = getProductPillar(slug);
  const country = getSeoCountry(countrySlug);
  if (!pillar || !country) return {};

  const url = absoluteUrl(solutionCountryPath(pillar.slug, country.slug));
  const title = `${pillar.title} in ${country.name}`;
  const description = `${pillar.description} Available for sites in ${country.hubs.slice(0, 3).join(", ")} and across ${country.name}, ${regionLabel(country.region)}.`;
  return {
    title,
    description,
    keywords: [
      ...pillar.keywords,
      `${pillar.title} ${country.shortName}`,
      `${pillar.h1} ${country.name}`,
      `SmartPatrol ${country.shortName}`,
      ...country.hubs.slice(0, 3).map((hub) => `${pillar.title} ${hub}`),
    ],
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      locale: country.locales[0],
      siteName: site.company,
    },
  };
}

export default async function SolutionCountryPage({ params }: Props) {
  const { slug, country: countrySlug } = await params;
  const pillar = getProductPillar(slug);
  const country = getSeoCountry(countrySlug);
  if (!pillar || !country) notFound();

  const pageUrl = absoluteUrl(solutionCountryPath(pillar.slug, country.slug));
  const nearby = SEO_COUNTRIES.filter(
    (item) => item.region === country.region && item.slug !== country.slug,
  ).slice(0, 10);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: `${pillar.title} in ${country.name}`,
        description: pillar.description,
        url: pageUrl,
        about: { "@type": "Country", name: country.name },
        isPartOf: { "@type": "WebSite", name: site.company, url: site.url },
      },
      {
        "@type": "Service",
        name: `${pillar.title} in ${country.name}`,
        description: pillar.description,
        provider: { "@type": "Organization", name: site.company, url: site.url },
        areaServed: country.name,
        serviceType: pillar.title,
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
            item: absoluteUrl(`/solutions/${pillar.slug}`),
          },
          {
            "@type": "ListItem",
            position: 4,
            name: country.name,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="pb-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="border-b border-[var(--line)] bg-white py-8">
        <div className="shell max-w-3xl">
          <p className="eyebrow">
            {regionLabel(country.region)} · {country.shortName}
          </p>
          <h1 className="display mt-2 text-3xl font-extrabold sm:text-4xl">
            {pillar.h1} in {country.name}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--steel)]">
            {pillar.description} Scoped for {country.hubs.slice(0, 3).join(", ")}{" "}
            and sites across {country.name}.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/demo" className="btn-primary">
              Book a demo
            </Link>
            <Link href={`/solutions/${pillar.slug}`} className="btn-outline">
              Solution overview
            </Link>
            <Link href={`/regions/${country.slug}`} className="btn-outline">
              {country.shortName} overview
            </Link>
          </div>
        </div>
      </section>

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
        <div className="mt-6 space-y-5">
          {pillar.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="display text-xl font-extrabold">{section.heading}</h2>
              <div className="mt-2 space-y-2 text-sm leading-relaxed text-[var(--steel)]">
                {section.body.map((paragraph) => (
                  <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>

      <section className="shell py-8">
        <SolutionsSummaryTable
          heading={`Solutions for ${country.shortName}`}
          intro={`Compare SmartPatrol solutions available for sites in ${country.name}.`}
          countrySlug={country.slug}
        />
      </section>

      <section className="border-t border-[var(--line)] bg-[#f7fafc] py-8">
        <div className="shell">
          <h2 className="display text-xl font-extrabold">
            {pillar.title} in nearby markets
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
            {SEO_COUNTRIES.map((item) => (
              <li key={item.slug}>
                <Link
                  href={solutionCountryPath(pillar.slug, item.slug)}
                  className="text-[var(--teal-deep)] hover:underline"
                >
                  {item.shortName}
                </Link>
              </li>
            ))}
          </ul>
          {nearby.length ? (
            <p className="mt-3 text-sm text-[var(--steel)]">
              Nearby: {nearby.map((item) => item.shortName).join(", ")}
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CountryIndexCopy } from "@/components/CountryIndexCopy";
import { CountryPricingTable } from "@/components/CountryPricingTable";
import { QrPatrolFlowchart } from "@/components/QrPatrolFlowchart";
import { VisitorFlowchart } from "@/components/VisitorFlowchart";
import { solutionCountryPath } from "@/components/SolutionsSummaryTable";
import { countryStartingPrice } from "@/lib/countryPricing";
import { absoluteUrl, getProductPillar, PRODUCT_PILLARS } from "@/lib/seo";
import {
  isUsStateMarket,
  solutionCountryHreflangLanguages,
} from "@/lib/seoHreflang";
import { CORE_SOLUTION_LINKS } from "@/lib/solutions";
import {
  countryFaqs,
  getSeoCountry,
  regionLabel,
  SEO_COUNTRIES,
} from "@/lib/seoCountries";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string; country: string }> };

function countrySolutionName(title: string) {
  return title
    .replace(/\s+India\b/gi, "")
    .replace(/\s*\|\s*Vision AI$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function countryDisplayName(name: string) {
  return name === "United Kingdom" || name === "United States" ? `the ${name}` : name;
}

function countryHeading(h1: string, countryName: string) {
  const place = countryDisplayName(countryName);
  const localized = h1.replace(/for Indian sites$/i, `for sites in ${place}`);
  return localized.includes(countryName) ? localized : `${localized} in ${place}`;
}

function localizeCountryCopy(
  text: string,
  countryName: string,
  countrySlug: string,
  pillarSlug?: string,
) {
  if (countrySlug === "india") return text;
  const place = countryDisplayName(countryName);
  if (text.includes("₹")) {
    const start = pillarSlug ? countryStartingPrice(countrySlug, pillarSlug) : null;
    if (start) {
      return `${start.name} for ${countryName} starts at ${start.monthlyLabel}/mo, or ${start.annualLabel}/yr with the last 2 months free. Capacity above the starter band scales with the same package.`;
    }
    return `Package prices for ${countryName} are listed below in the local currency, with monthly billing and annual billing at 10 times the monthly price.`;
  }
  return text
    .replace(/for Indian sites/gi, `for sites in ${place}`)
    .replace(/Built for Indian security and facility operations/gi, `Built for security and facility operations in ${place}`)
    .replace(/built for Indian workforce and guard operations/gi, `built for workforce and guard operations in ${place}`)
    .replace(/Indian residential and commercial gates/gi, `residential and commercial gates in ${place}`)
    .replace(/Indian factories, campuses and societies/gi, `factories, campuses and societies in ${place}`)
    .replace(/vision AI security cameras India/gi, `vision AI security cameras in ${place}`)
    .replace(/ANPR software India/gi, `ANPR software for ${place}`)
    .replace(/pan-India sites/gi, `sites across ${place}`)
    .replace(/for Madurai and/gi, "from Madurai for")
    .replace(/across India/gi, `across ${place}`)
    .replace(/for India/gi, `for ${place}`)
    .replace(/\bIndian\b/g, place)
    .replace(/\bIndia\b/g, countryName);
}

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
  const solutionName = countrySolutionName(pillar.title);
  const place = countryDisplayName(country.name);
  const title = `${solutionName} in ${place}`;
  const region = regionLabel(country.region);
  const across =
    country.region === "india" ? "across India" : `across ${place}, ${region}`;
  const description = `${solutionName} for sites in ${country.hubs.slice(0, 3).join(", ")} and ${across}. ${localizeCountryCopy(pillar.description, country.name, country.slug)}`;
  return {
    title,
    description,
    keywords: [
      ...pillar.keywords,
      `${solutionName} ${country.shortName}`,
      `${solutionName} ${country.name}`,
      countryHeading(pillar.h1, country.name),
      `SmartPatrol ${country.shortName}`,
      ...country.hubs.slice(0, 3).map((hub) => `${solutionName} ${hub}`),
    ],
    alternates: {
      canonical: url,
      languages: isUsStateMarket(country.slug)
        ? undefined
        : solutionCountryHreflangLanguages(pillar.slug),
    },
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
        name: `${countrySolutionName(pillar.title)} in ${countryDisplayName(country.name)}`,
        description: localizeCountryCopy(pillar.description, country.name, country.slug),
        url: pageUrl,
        about: { "@type": "Country", name: country.name },
        isPartOf: { "@type": "WebSite", name: site.company, url: site.url },
      },
      {
        "@type": "Service",
        name: `${countrySolutionName(pillar.title)} in ${countryDisplayName(country.name)}`,
        description: localizeCountryCopy(pillar.description, country.name, country.slug),
        provider: { "@type": "Organization", name: site.company, url: site.url },
        areaServed: country.name,
        serviceType: countrySolutionName(pillar.title),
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
            name: countrySolutionName(pillar.title),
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
            {countryHeading(pillar.h1, country.name)}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--steel)]">
            {localizeCountryCopy(pillar.description, country.name, country.slug)}{" "}
            Scoped for {country.hubs.slice(0, 3).join(", ")} and sites across{" "}
            {countryDisplayName(country.name)}.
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
        {countryStartingPrice(country.slug, pillar.slug) ? (
          <p className="mb-6 rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--navy)]">
            {countryStartingPrice(country.slug, pillar.slug)?.name} for {country.shortName}:{" "}
            <strong>{countryStartingPrice(country.slug, pillar.slug)?.monthlyLabel}/mo</strong>
            {" · "}
            annual <strong>{countryStartingPrice(country.slug, pillar.slug)?.annualLabel}</strong>
            {" "}
            (last 2 months free).
          </p>
        ) : (
          <p className="mb-6 rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--navy)]">
            Vision AI, industry and custom packages for {country.shortName} are quoted for the site.
          </p>
        )}
        <ul className="grid gap-3 sm:grid-cols-3">
          {pillar.highlights.map((item) => (
            <li
              key={item}
              className="rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--navy)]"
            >
                {localizeCountryCopy(item, country.name, country.slug, pillar.slug)}
            </li>
          ))}
        </ul>
        <div className="mt-6 space-y-5">
          {pillar.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="display text-xl font-extrabold">
                {localizeCountryCopy(section.heading, country.name, country.slug, pillar.slug)}
                {" · "}
                {country.hubs[0] || country.shortName}
              </h2>
              <div className="mt-2 space-y-2 text-sm leading-relaxed text-[var(--steel)]">
                {section.body.map((paragraph) => (
                  <p key={paragraph.slice(0, 48)}>
                    {localizeCountryCopy(paragraph, country.name, country.slug, pillar.slug)}
                  </p>
                ))}
                <p>
                  {country.shortName} teams usually prove this on a {country.hubs[0] || country.name}{" "}
                  site first, then extend the same workflow to{" "}
                  {country.hubs.slice(1, 4).join(", ") || country.name}.
                </p>
              </div>
            </section>
          ))}
        </div>
      </section>

      {pillar.slug === "qr-checkpoint-guard-tour" ? (
        <QrPatrolFlowchart
          heading={`QR checkpoint scan patrolling flow in ${country.shortName}`}
        />
      ) : null}

      {pillar.slug === "visitor-management-system" ? (
        <VisitorFlowchart
          heading={`Visitor management flow chart in ${country.shortName}`}
        />
      ) : null}

      <CountryIndexCopy
        country={country}
        topic={countrySolutionName(pillar.title)}
        pillarSlug={pillar.slug}
      />

      <section className="shell py-8">
        <CountryPricingTable countrySlug={country.slug} />
      </section>

      <section className="shell py-8">
        <h2 className="display text-xl font-extrabold">
          Other SmartPatrol modules in {country.shortName}
        </h2>
        <p className="mt-2 text-sm text-[var(--steel)]">
          After the {country.hubs[0] || country.name} pilot, sites in{" "}
          {country.hubs.slice(0, 3).join(", ")} usually add the next module.
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {CORE_SOLUTION_LINKS.filter(
            (item) => item.href !== `/solutions/${pillar.slug}`,
          ).map((item) => (
            <li key={item.href}>
              <Link
                href={
                  item.href.startsWith("/solutions/")
                    ? solutionCountryPath(item.href.replace("/solutions/", ""), country.slug)
                    : item.href
                }
                className="font-semibold text-[var(--teal-deep)] hover:underline"
              >
                {item.href.startsWith("/solutions/")
                  ? `${item.label} in ${country.shortName}`
                  : item.label}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/campaigns/cctv-ai"
              className="font-semibold text-[var(--teal-deep)] hover:underline"
            >
              CCTV AI solutions
            </Link>
          </li>
          {pillar.slug !== "vision-ai-cctv" ? (
            <li>
              <Link
                href={solutionCountryPath("vision-ai-cctv", country.slug)}
                className="font-semibold text-[var(--teal-deep)] hover:underline"
              >
                Vision AI CCTV in {country.shortName}
              </Link>
            </li>
          ) : null}
        </ul>
      </section>

      <section className="shell py-8">
        <h2 className="display text-xl font-extrabold">
          {countrySolutionName(pillar.title)} questions in {country.shortName}
        </h2>
        <div className="mt-4 space-y-4">
          {countryFaqs(country).map((faq) => (
            <div key={faq.q}>
              <h3 className="font-bold text-[var(--ink)]">{faq.q}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--steel)]">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-[var(--line)] bg-[#f7fafc] py-8">
        <div className="shell">
          <h2 className="display text-xl font-extrabold">
            {countrySolutionName(pillar.title)} in nearby markets
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
            {nearby.map((item) => (
              <li key={item.slug}>
                <Link
                  href={solutionCountryPath(pillar.slug, item.slug)}
                  className="text-[var(--teal-deep)] hover:underline"
                >
                  {item.shortName}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/regions" className="text-[var(--teal-deep)] hover:underline">
                All regions →
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}

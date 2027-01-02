import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CctvAiCampaignView } from "@/components/CctvAiCampaignView";
import {
  cctvAiCampaignDescription,
  cctvAiCampaignKeywords,
  cctvAiCampaignTitle,
  cctvAiPosterPath,
  cctvAiCountryParams,
  cctvAiCountryPath,
  getCctvAiCampaign,
  resolveCctvAiCountry,
} from "@/lib/cctvAiCampaigns";
import { absoluteUrl } from "@/lib/seo";
import {
  cctvCountryHreflangLanguages,
  isUsStateMarket,
} from "@/lib/seoHreflang";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string; country: string }> };

export function generateStaticParams() {
  return cctvAiCountryParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, country: countrySlug } = await params;
  const campaign = getCctvAiCampaign(slug);
  const country = resolveCctvAiCountry(countrySlug);
  if (!campaign || !country) return {};
  const url = absoluteUrl(cctvAiCountryPath(campaign.slug, country.slug));
  const title = cctvAiCampaignTitle(campaign, country);
  const description = cctvAiCampaignDescription(campaign, country);
  return {
    title,
    description,
    keywords: cctvAiCampaignKeywords(campaign, country),
    alternates: {
      canonical: url,
      languages: isUsStateMarket(country.slug)
        ? undefined
        : cctvCountryHreflangLanguages(campaign.slug),
    },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      locale: country.locales[0],
      alternateLocale: country.locales.slice(1),
      siteName: site.company,
      images: [
        {
          url: absoluteUrl(cctvAiPosterPath(campaign.slug)),
          width: 1920,
          height: 1080,
          alt: `${campaign.shortTitle} in ${country.name}`,
        },
      ],
    },
  };
}

export default async function CctvAiCountryCampaignPage({ params }: Props) {
  const { slug, country: countrySlug } = await params;
  const campaign = getCctvAiCampaign(slug);
  const country = resolveCctvAiCountry(countrySlug);
  if (!campaign || !country) notFound();
  return <CctvAiCampaignView campaign={campaign} country={country} />;
}

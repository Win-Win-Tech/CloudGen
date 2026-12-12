import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CctvAiCampaignView } from "@/components/CctvAiCampaignView";
import {
  cctvAiCampaignDescription,
  cctvAiCampaignKeywords,
  cctvAiCampaignTitle,
  cctvAiCountryParams,
  cctvAiCountryPath,
  getCctvAiCampaign,
  resolveCctvAiCountry,
} from "@/lib/cctvAiCampaigns";
import { absoluteUrl } from "@/lib/seo";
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
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      locale: country.locales[0],
      alternateLocale: country.locales.slice(1),
      siteName: site.company,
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

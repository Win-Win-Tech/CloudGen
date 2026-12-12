import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CctvAiCampaignView } from "@/components/CctvAiCampaignView";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCampaignDescription,
  cctvAiCampaignKeywords,
  cctvAiCampaignPath,
  cctvAiCampaignTitle,
  cctvAiPosterPath,
  cctvAiVideoPath,
  getCctvAiCampaign,
} from "@/lib/cctvAiCampaigns";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CCTV_AI_CAMPAIGNS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const campaign = getCctvAiCampaign(slug);
  if (!campaign) return {};
  const url = absoluteUrl(cctvAiCampaignPath(campaign.slug));
  const title = cctvAiCampaignTitle(campaign);
  const description = cctvAiCampaignDescription(campaign);
  return {
    title,
    description,
    keywords: cctvAiCampaignKeywords(campaign),
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: site.company,
      videos: [
        {
          url: absoluteUrl(cctvAiVideoPath(campaign.slug)),
          type: "video/mp4",
          width: 1920,
          height: 1080,
        },
      ],
      images: [
        {
          url: absoluteUrl(cctvAiPosterPath(campaign.slug)),
          width: 1920,
          height: 1080,
          alt: campaign.title,
        },
      ],
    },
  };
}

export default async function CctvAiCampaignPage({ params }: Props) {
  const { slug } = await params;
  const campaign = getCctvAiCampaign(slug);
  if (!campaign) notFound();
  return <CctvAiCampaignView campaign={campaign} />;
}

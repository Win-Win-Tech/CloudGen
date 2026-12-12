import Link from "next/link";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCampaignPath,
  cctvAiPosterPath,
} from "@/lib/cctvAiCampaigns";

export function CctvAiSolutionsGrid({
  heading = "CCTV AI surveillance solutions",
  intro = "Seven camera solutions detect an event and trigger SOS alerts. Each one is available as a quote for sites in India, APAC, EMEA and the US.",
}: {
  heading?: string;
  intro?: string;
}) {
  return (
    <div>
      <p className="eyebrow">CCTV AI surveillance</p>
      <h2 className="display mt-2 text-3xl font-extrabold">{heading}</h2>
      <p className="mt-3 max-w-3xl text-[var(--steel)]">{intro}</p>
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {CCTV_AI_CAMPAIGNS.map((campaign) => (
          <li key={campaign.slug} className="card-panel overflow-hidden">
            <Link href={cctvAiCampaignPath(campaign.slug)} className="block bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cctvAiPosterPath(campaign.slug)}
                alt={`${campaign.shortTitle} campaign`}
                className="aspect-video w-full object-cover"
              />
            </Link>
            <div className="p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--teal-deep)]">
                CCTV
              </p>
              <h3 className="mt-2 text-lg font-bold text-[var(--ink)]">
                <Link
                  href={cctvAiCampaignPath(campaign.slug)}
                  className="hover:text-[var(--teal-deep)]"
                >
                  {campaign.shortTitle}
                </Link>
              </h3>
              <p className="mt-2 text-sm font-semibold text-[var(--navy)]">
                {campaign.flow}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--steel)]">
                {campaign.summary}
              </p>
              <Link
                href={cctvAiCampaignPath(campaign.slug)}
                className="mt-3 inline-block text-sm font-semibold text-[var(--teal-deep)] hover:underline"
              >
                View solution →
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/campaigns/cctv-ai" className="btn-outline">
          All CCTV AI solutions
        </Link>
        <Link href="/solutions/vision-ai-cctv" className="btn-outline">
          Vision AI product
        </Link>
      </div>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCampaignPath,
  cctvAiImagePath,
} from "@/lib/cctvAiCampaigns";

export function CctvAiSolutionsGrid({
  heading = "CCTV AI surveillance solutions",
  intro = "Seven camera solutions detect an event and trigger SOS alerts. Each one is available as a quote for sites in India, APAC, EMEA and the US.",
  compact = true,
}: {
  heading?: string;
  intro?: string;
  compact?: boolean;
}) {
  return (
    <div>
      <p className="eyebrow">CCTV AI surveillance</p>
      <h2 className={`display mt-1 font-extrabold ${compact ? "text-2xl" : "text-3xl"}`}>
        {heading}
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--steel)] sm:text-base">
        {intro}
      </p>
      <ul
        className={
          compact
            ? "mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            : "mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
        }
      >
        {CCTV_AI_CAMPAIGNS.map((campaign) => (
          <li key={campaign.slug} className="card-panel overflow-hidden">
            <Link href={cctvAiCampaignPath(campaign.slug)} className="relative block aspect-[16/10] bg-[#10283a]">
              <Image
                src={cctvAiImagePath(campaign.slug)}
                alt={campaign.imageAlt}
                fill
                sizes={compact ? "(min-width: 1280px) 280px, (min-width: 640px) 45vw, 100vw" : "(min-width: 1280px) 360px, (min-width: 640px) 45vw, 100vw"}
                className="object-contain object-center"
              />
            </Link>
            <div className={compact ? "p-3.5" : "p-5"}>
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--teal-deep)]">
                CCTV
              </p>
              <h3 className={`mt-1 font-bold text-[var(--ink)] ${compact ? "text-base" : "mt-2 text-lg"}`}>
                <Link
                  href={cctvAiCampaignPath(campaign.slug)}
                  className="hover:text-[var(--teal-deep)]"
                >
                  {campaign.shortTitle}
                </Link>
              </h3>
              <p className="mt-2 text-sm font-semibold leading-snug text-[var(--navy)]">
                {campaign.problem}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--steel)]">
                {campaign.solution}
              </p>
              <Link
                href={cctvAiCampaignPath(campaign.slug)}
                className="mt-2 inline-block text-sm font-semibold text-[var(--teal-deep)] hover:underline"
              >
                View solution →
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <div className={`${compact ? "mt-4" : "mt-6"} flex flex-wrap gap-3`}>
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

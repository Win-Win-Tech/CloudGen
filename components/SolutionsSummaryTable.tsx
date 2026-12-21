import Link from "next/link";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCampaignPath,
  cctvAiCountryPath,
} from "@/lib/cctvAiCampaigns";

export function solutionCountryPath(slug: string, countrySlug: string) {
  return `/solutions/${slug}/${countrySlug}`;
}

type SummaryRow = {
  name: string;
  detail: string;
  result: string;
  href: string;
};

const CORE_ROWS: Array<SummaryRow & { slug?: string }> = [
  {
    name: "Attendance",
    detail: "Guards punch with face, liveness and geofence checks.",
    result: "Know who is on duty, and when.",
    href: "/solutions/face-biometric-attendance",
    slug: "face-biometric-attendance",
  },
  {
    name: "QR code checkpoint scan",
    detail: "Guards scan QR points on route with time and location proof.",
    result: "A record of every patrol round.",
    href: "/solutions/qr-checkpoint-guard-tour",
    slug: "qr-checkpoint-guard-tour",
  },
  {
    name: "Visitor management",
    detail: "Visitor passes, host approval and a clear entry trail.",
    result: "A searchable visitor history.",
    href: "/solutions/visitor-management-system",
    slug: "visitor-management-system",
  },
  {
    name: "Vehicle management",
    detail: "Plate match, boom barrier open and close, overstay and SOS lists.",
    result: "Controlled vehicle entry and exit.",
    href: "/solutions/vehicle-management-system",
    slug: "vehicle-management-system",
  },
  {
    name: "Incident management",
    detail: "Guards report site incidents and complaints with a ticket trail.",
    result: "Every incident has an owner and a close-out.",
    href: "/app",
  },
];

const VISION_ROW: SummaryRow & { slug?: string } = {
  name: "Vision AI CCTV",
  detail: "CCTV attendance, people counting, ANPR and ID card OCR.",
  result: "Camera checks on existing CCTV.",
  href: "/solutions/vision-ai-cctv",
  slug: "vision-ai-cctv",
};

function cctvRows(countrySlug?: string): SummaryRow[] {
  return CCTV_AI_CAMPAIGNS.map((campaign) => ({
    name: campaign.shortTitle,
    detail: campaign.flow,
    result: campaign.trigger,
    href: countrySlug
      ? cctvAiCountryPath(campaign.slug, countrySlug)
      : cctvAiCampaignPath(campaign.slug),
  }));
}

function coreRows(countrySlug?: string): SummaryRow[] {
  const localize = (row: SummaryRow & { slug?: string }): SummaryRow => ({
    ...row,
    href:
      countrySlug && row.slug
        ? solutionCountryPath(row.slug, countrySlug)
        : row.href,
  });
  return [...CORE_ROWS.map(localize), ...cctvRows(countrySlug), localize(VISION_ROW)];
}

export function SolutionsSummaryTable({
  heading = "Solutions summary",
  intro = "Scan the full list, then open the solution that matches the site.",
  scope = "all",
  countrySlug,
}: {
  heading?: string;
  intro?: string;
  scope?: "all" | "cctv";
  countrySlug?: string;
}) {
  const rows =
    scope === "cctv"
      ? cctvRows(countrySlug)
      : coreRows(countrySlug);

  return (
    <div>
      <p className="eyebrow">
        {scope === "cctv" ? "CCTV AI surveillance" : "All solutions"}
      </p>
      <h2 className="display mt-1 text-2xl font-extrabold">{heading}</h2>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[var(--steel)]">
        {intro}
      </p>
      <ul className="mt-4 divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-white md:hidden">
        {rows.map((row) => (
          <li key={row.name} className="px-3 py-3">
            <Link href={row.href} className="font-semibold text-[var(--ink)] hover:text-[var(--teal-deep)]">
              {row.name}
            </Link>
            <p className="mt-1 text-sm leading-relaxed text-[var(--navy)]">{row.detail}</p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--steel)]">{row.result}</p>
            <Link
              href={row.href}
              className="mt-1 inline-block text-sm font-semibold text-[var(--teal-deep)] hover:underline"
            >
              View
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-white md:block">
        <table className="min-w-[720px] w-full border-collapse text-left text-sm">
          <caption className="sr-only">{heading}</caption>
          <thead>
            <tr className="border-b border-[var(--line)] bg-[#f7fafc]">
              <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--steel)]">
                Solution
              </th>
              <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--steel)]">
                What it does
              </th>
              <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--steel)]">
                Result
              </th>
              <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--steel)]">
                Details
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-b border-[var(--line)] last:border-0">
                <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">
                  <Link href={row.href} className="hover:text-[var(--teal-deep)]">
                    {row.name}
                  </Link>
                </td>
                <td className="px-3 py-2.5 text-[var(--navy)]">{row.detail}</td>
                <td className="px-3 py-2.5 text-[var(--steel)]">{row.result}</td>
                <td className="px-3 py-2.5">
                  <Link
                    href={row.href}
                    className="whitespace-nowrap font-semibold text-[var(--teal-deep)] hover:underline"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import Link from "next/link";
import { countryPackagePrices } from "@/lib/countryPricing";
import { getSeoCountry, regionLabel } from "@/lib/seoCountries";
import { getSolution } from "@/lib/solutions";

export function CountryPricingTable({ countrySlug }: { countrySlug: string }) {
  const country = getSeoCountry(countrySlug);
  if (!country) return null;
  const rows = countryPackagePrices(country.slug);
  const currency = rows[0]?.currency || country.currencyHint;

  return (
    <div>
      <p className="eyebrow">
        {regionLabel(country.region)} · {currency}
      </p>
      <h2 className="display mt-1 text-2xl font-extrabold">
        Package pricing for {country.shortName}
      </h2>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[var(--steel)]">
        Monthly and annual prices for {country.name} in {currency}.
        Annual billing charges 10 months, so the last 2 months are free.
        {country.slug === "india"
          ? " Domestic checkout adds 18% GST, and Razorpay collects INR."
          : " Razorpay collects the INR equivalent."}
      </p>
      <ul className="mt-4 divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-white md:hidden">
        {rows.map((row) => (
          <li key={row.packageId} className="px-3 py-3">
            <p className="font-semibold text-[var(--ink)]">{row.name}</p>
            <p className="mt-0.5 text-xs text-[var(--steel)]">{row.unitLimit}</p>
            <p className="mt-1 text-sm text-[var(--navy)]">
              {row.solutions
                .map((id) => {
                  try {
                    return getSolution(id).name;
                  } catch {
                    return id;
                  }
                })
                .join(", ")}
            </p>
            <p className="mt-2 text-sm font-semibold text-[var(--ink)]">
              {row.quoteOnly ? "Custom quote" : `${row.monthlyLabel}/mo · ${row.annualLabel}/yr`}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-4 hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-white md:block">
        <table className="min-w-[720px] w-full border-collapse text-left text-sm">
          <caption className="sr-only">Package pricing for {country.name}</caption>
          <thead>
            <tr className="border-b border-[var(--line)] bg-[#f7fafc]">
              <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--steel)]">
                Package
              </th>
              <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--steel)]">
                Solutions
              </th>
              <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--steel)]">
                Monthly
              </th>
              <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--steel)]">
                Annual
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.packageId} className="border-b border-[var(--line)] last:border-0">
                <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">
                  {row.name}
                  <span className="mt-0.5 block text-xs font-medium text-[var(--steel)]">
                    {row.unitLimit}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-[var(--navy)]">
                  {row.solutions
                    .map((id) => {
                      try {
                        return getSolution(id).name;
                      } catch {
                        return id;
                      }
                    })
                    .join(", ")}
                </td>
                <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">
                  {row.quoteOnly ? "Custom quote" : `${row.monthlyLabel}/mo`}
                </td>
                <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">
                  {row.quoteOnly ? "Custom quote" : `${row.annualLabel}/yr`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm">
        <Link
          href={`/pricing?country=${country.slug}`}
          className="font-semibold text-[var(--teal-deep)] hover:underline"
        >
          Configure {country.shortName} pricing
        </Link>
      </p>
    </div>
  );
}

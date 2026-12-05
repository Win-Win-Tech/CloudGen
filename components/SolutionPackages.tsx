import Link from "next/link";
import {
  ANNUAL_MONTHS_CHARGED,
  formatUSD,
  SOLUTION_PACKAGES,
  solutionsForPackage,
} from "@/lib/solutions";

type Props = {
  showCatalogHint?: boolean;
};

const SHORT_NAME: Record<string, string> = {
  face: "Attendance",
  "qr-patrol": "Checkpoint",
  visitor: "Visitor",
  vehicle: "Vehicle",
  "workforce-duo": "Workforce Duo",
  "gate-duo": "Gate Duo",
  "site-ops": "Site Ops Suite",
  "vision-ai": "Vision AI",
  industry: "Industry Suite",
  custom: "Custom Build",
};

export function SolutionPackages({ showCatalogHint = true }: Props) {
  const paid = SOLUTION_PACKAGES.filter((p) => !p.quoteOnly);
  const quote = SOLUTION_PACKAGES.filter((p) => p.quoteOnly);

  return (
    <div className="space-y-10">
      {showCatalogHint ? (
        <div className="max-w-3xl">
          <p className="eyebrow">SmartPatrol packages · USD</p>
          <h2 className="display mt-2 text-3xl font-extrabold sm:text-4xl">
            Pick the stack that matches your site
          </h2>
          <p className="mt-3 text-[var(--steel)] leading-relaxed">
            Buy a single module, combine Face + QR, or take Site Ops Suite.
            Ticket Complaints Tracking is included on every package. Annual
            billing = {ANNUAL_MONTHS_CHARGED} months charged for 12 months
            access.
          </p>
        </div>
      ) : null}

      <div>
        <h3 className="display text-xl font-extrabold">Ready to subscribe</h3>
        <p className="mt-1 text-sm text-[var(--steel)]">
          Published prices — configure capacity on Pricing.
        </p>
        <div className="mt-5 grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
          {paid.map((pkg) => {
            const included = solutionsForPackage(pkg);
            return (
              <article
                key={pkg.id}
                className={`relative flex h-full flex-col border-t-2 pt-5 ${
                  pkg.popular
                    ? "border-[var(--orange)]"
                    : "border-[var(--teal)]"
                }`}
              >
                {pkg.popular ? (
                  <span className="mb-2 inline-flex w-fit rounded-md bg-[var(--orange)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                    Most popular
                  </span>
                ) : null}
                <p className="display text-2xl font-extrabold">
                  {SHORT_NAME[pkg.id] ?? pkg.name}
                </p>
                <p className="mt-2 min-h-[3.5rem] text-sm leading-relaxed text-[var(--steel)]">
                  {pkg.blurb}
                </p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[var(--teal-deep)]">
                  {pkg.unitLimit}
                </p>

                {pkg.usdMonthly == null ? (
                  <p className="display mt-4 text-3xl font-extrabold text-[var(--ink)]">
                    Custom quote
                  </p>
                ) : (
                  <>
                    <p className="display mt-4 text-4xl font-extrabold text-[var(--ink)]">
                      {formatUSD(pkg.usdMonthly)}
                      <span className="ml-1 text-sm font-semibold text-[var(--steel)]">
                        /mo
                      </span>
                    </p>
                    <p className="mt-1 text-sm text-[var(--navy)]">
                      {formatUSD(pkg.usdAnnual!)} / year · setup{" "}
                      {formatUSD(pkg.usdSetup!)}
                    </p>
                  </>
                )}

                <p className="mt-3 text-xs font-semibold text-[var(--teal-deep)]">
                  {pkg.bestFor}
                </p>
                <ul className="mt-4 flex-1 space-y-2 text-sm text-[var(--navy)]">
                  {pkg.highlights.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-sm bg-[var(--teal)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <details className="mt-4 border-t border-[var(--line)] pt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-[var(--navy)]">
                    Included solutions ({included.length})
                  </summary>
                  <ul className="mt-3 space-y-2 text-xs text-[var(--steel)]">
                    {included.map((solution) => (
                      <li key={solution.id}>
                        <span className="font-semibold text-[var(--navy)]">
                          {solution.platform}
                        </span>
                        {" — "}
                        {solution.name}
                      </li>
                    ))}
                  </ul>
                </details>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/pricing#configure" className="btn-primary">
                    Configure & pay
                  </Link>
                  <Link
                    href={`/demo?interest=${encodeURIComponent(pkg.name + " package")}`}
                    className="btn-outline"
                  >
                    Request demo
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="display text-xl font-extrabold">Quote-only</h3>
        <p className="mt-1 text-sm text-[var(--steel)]">
          Scoped per cameras, industry workflow or custom build.
        </p>
        <div className="mt-5 grid gap-6 md:grid-cols-3">
          {quote.map((pkg) => {
            const included = solutionsForPackage(pkg);
            return (
              <article
                key={pkg.id}
                className="flex flex-col border-t border-[var(--line)] pt-5"
              >
                <p className="display text-xl font-extrabold">
                  {SHORT_NAME[pkg.id] ?? pkg.name}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--steel)]">
                  {pkg.blurb}
                </p>
                <p className="display mt-4 text-2xl font-extrabold">
                  Custom quote
                </p>
                <ul className="mt-4 space-y-2 text-sm text-[var(--navy)]">
                  {pkg.highlights.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-sm bg-[var(--teal)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <details className="mt-4 border-t border-[var(--line)] pt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-[var(--navy)]">
                    Included solutions ({included.length})
                  </summary>
                  <ul className="mt-3 space-y-2 text-xs text-[var(--steel)]">
                    {included.map((solution) => (
                      <li key={solution.id}>
                        <span className="font-semibold text-[var(--navy)]">
                          {solution.platform}
                        </span>
                        {" — "}
                        {solution.name}
                      </li>
                    ))}
                  </ul>
                </details>
                <div className="mt-5">
                  <Link
                    href={`/demo?interest=${encodeURIComponent(pkg.name + " quote")}`}
                    className="btn-primary"
                  >
                    Request quote
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

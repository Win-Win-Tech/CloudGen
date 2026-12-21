"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  formatCountryMoney,
  pricingCountries,
  quoteMarketPackage,
} from "@/lib/countryPricing";
import { regionLabel } from "@/lib/seoCountries";
import {
  ANNUAL_MONTHS_CHARGED,
  clampCount,
  CODE_COUNT,
  formatUSD,
  formatINR,
  GST_PERCENT_LABEL,
  packageDimensions,
  qtySummary,
  SITE_COUNT,
  SOLUTION_PACKAGES,
  USER_COUNT,
  type PackageBilling,
  type SolutionPackageId,
} from "@/lib/solutions";

const PAID_PACKAGES = SOLUTION_PACKAGES.filter((p) => !p.quoteOnly);
const QUOTE_PACKAGES = SOLUTION_PACKAGES.filter((p) => p.quoteOnly);

function CapacitySlider({
  label,
  value,
  unit,
  min,
  max,
  onChange,
  ariaLabel,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
  ariaLabel: string;
}) {
  return (
    <div className="block">
      <div className="mb-3 flex items-end justify-between gap-3">
        <span className="text-sm font-semibold text-[var(--navy)]">{label}</span>
        <label className="flex items-center gap-2">
          <input
            className="input w-20 py-1 text-right display text-xl font-extrabold"
            type="number"
            min={min}
            max={max}
            step={1}
            value={value}
            onChange={(e) => onChange(clampCount(Number(e.target.value), min, max, value))}
            aria-label={`${ariaLabel} count`}
          />
          <span className="text-sm font-semibold text-[var(--steel)]">{unit}</span>
        </label>
      </div>
      <input
        className="range"
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(clampCount(Number(e.target.value), min, max, value))}
        aria-label={ariaLabel}
      />
      <div className="mt-2 flex justify-between text-[11px] font-medium text-[var(--steel)]">
        <button type="button" className="hover:text-[var(--teal-deep)]" onClick={() => onChange(min)}>
          {min}
        </button>
        <button type="button" className="hover:text-[var(--teal-deep)]" onClick={() => onChange(max)}>
          {max}
        </button>
      </div>
    </div>
  );
}

function formatShown(
  amount: number,
  localCurrency: string | undefined,
) {
  if (!localCurrency || localCurrency === "INR") return formatINR(amount);
  if (localCurrency === "USD") return formatUSD(amount);
  return formatCountryMoney(amount, localCurrency);
}

export function PackagePricingCalculator({
  initialCountry = "india",
}: {
  initialCountry?: string;
}) {
  const countries = pricingCountries();
  const [packageId, setPackageId] = useState<SolutionPackageId>("site-ops");
  const [billing, setBilling] = useState<PackageBilling>("annual");
  const [countrySlug, setCountrySlug] = useState(
    countries.some((country) => country.slug === initialCountry) ? initialCountry : "india",
  );
  const [indiaCurrency, setIndiaCurrency] = useState<"INR" | "USD">("INR");
  const [users, setUsers] = useState<number>(USER_COUNT.min);
  const [codes, setCodes] = useState<number>(CODE_COUNT.min);
  const [visitorSites, setVisitorSites] = useState<number>(SITE_COUNT.min);
  const [vehicleSites, setVehicleSites] = useState<number>(SITE_COUNT.min);

  const currency = countrySlug === "india" ? indiaCurrency : "USD";
  const shownCountry = countries.find((country) => country.slug === countrySlug);
  const shownCurrency =
    countrySlug === "india" ? indiaCurrency : shownCountry?.currencyHint || "USD";
  const dims = packageDimensions(packageId);
  const qty = useMemo(
    () => ({
      users,
      codes,
      visitorSites,
      vehicleSites,
    }),
    [users, codes, visitorSites, vehicleSites],
  );

  const quote = useMemo(
    () => quoteMarketPackage(packageId, billing, qty, currency, countrySlug),
    [packageId, billing, qty, currency, countrySlug],
  );

  const selected = quote.pkg;
  const hasCapacity =
    dims.users || dims.codes || dims.visitorSites || dims.vehicleSites;
  const atOnlineCap =
    (dims.users && users === USER_COUNT.max) ||
    (dims.codes && codes === CODE_COUNT.max) ||
    (dims.visitorSites && visitorSites === SITE_COUNT.max) ||
    (dims.vehicleSites && vehicleSites === SITE_COUNT.max);

  function selectPackage(id: SolutionPackageId) {
    setPackageId(id);
    setUsers(USER_COUNT.min);
    setCodes(CODE_COUNT.min);
    setVisitorSites(SITE_COUNT.min);
    setVehicleSites(SITE_COUNT.min);
  }

  const checkoutHref =
    !quote.needsQuote && quote.inrDue != null
      ? `/checkout?package=${packageId}&billing=${billing}&currency=${currency}&country=${countrySlug}&users=${qty.users}&codes=${qty.codes}&visitorSites=${qty.visitorSites}&vehicleSites=${qty.vehicleSites}`
      : `/demo?interest=${encodeURIComponent(selected.name + " quote")}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-[var(--line)] bg-[linear-gradient(165deg,#ffffff_0%,#f4f8fb_100%)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--steel)]">
            Billing cycle
          </p>
          <div
            className="mt-2 inline-flex rounded-lg border border-[var(--line)] bg-white p-1 shadow-sm"
            role="group"
            aria-label="Billing cycle"
          >
            <button
              type="button"
              className={`rounded-md px-4 py-2 text-sm font-bold transition ${
                billing === "monthly"
                  ? "bg-[var(--ink)] text-white shadow-sm"
                  : "text-[var(--steel)] hover:text-[var(--navy)]"
              }`}
              onClick={() => setBilling("monthly")}
              aria-pressed={billing === "monthly"}
            >
              Monthly
            </button>
            <button
              type="button"
              className={`rounded-md px-4 py-2 text-sm font-bold transition ${
                billing === "annual"
                  ? "bg-[var(--ink)] text-white shadow-sm"
                  : "text-[var(--steel)] hover:text-[var(--navy)]"
              }`}
              onClick={() => setBilling("annual")}
              aria-pressed={billing === "annual"}
            >
              Annual
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  billing === "annual"
                    ? "bg-[#d4af55] text-[var(--ink)]"
                    : "bg-[var(--mist)] text-[var(--teal-deep)]"
                }`}
              >
                2 months free
              </span>
            </button>
          </div>
          <p className="mt-2 text-xs text-[var(--steel)]">
            {billing === "annual"
              ? `Pay for ${ANNUAL_MONTHS_CHARGED} months · get 12 months access`
              : "Billed every month · switch to Annual anytime"}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <label className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--steel)]">
            Country
            <select
              className="mt-1 block min-w-[14rem] rounded-md border border-[var(--line)] bg-white px-2.5 py-1.5 text-xs font-bold normal-case tracking-normal text-[var(--navy)]"
              value={countrySlug}
              onChange={(e) => setCountrySlug(e.target.value)}
            >
              {(["india", "apac", "emea", "us"] as const).map((region) => (
                <optgroup key={region} label={regionLabel(region)}>
                  {countries
                    .filter((country) => country.region === region)
                    .map((country) => (
                      <option key={country.slug} value={country.slug}>
                        {country.name} · {country.currencyHint}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <p className="text-xs font-semibold text-[var(--navy)]">
            Prices in {shownCurrency}
            {countrySlug === "india" && indiaCurrency === "INR" ? " · GST extra" : " · LUT, GST nil"}
          </p>
          {countrySlug === "india" ? (
            <div className="flex gap-2" role="group" aria-label="India checkout currency">
              <button
                type="button"
                onClick={() => setIndiaCurrency("INR")}
                className={`rounded-md border px-2.5 py-1 text-xs font-bold uppercase tracking-wide transition ${
                  indiaCurrency === "INR"
                    ? "border-[var(--teal-deep)] bg-[var(--teal-deep)] text-white"
                    : "border-[var(--line)] bg-white text-[var(--steel)]"
                }`}
              >
                INR · GST
              </button>
              <button
                type="button"
                onClick={() => setIndiaCurrency("USD")}
                className={`rounded-md border px-2.5 py-1 text-xs font-bold uppercase tracking-wide transition ${
                  indiaCurrency === "USD"
                    ? "border-[var(--teal-deep)] bg-[var(--teal-deep)] text-white"
                    : "border-[var(--line)] bg-white text-[var(--steel)]"
                }`}
              >
                USD export · LUT
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div>
        <h2 className="display text-lg font-extrabold sm:text-xl">
          1 · Choose package
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {PAID_PACKAGES.map((pkg) => {
            const active = packageId === pkg.id;
            const fromQuote = quoteMarketPackage(pkg.id, billing, undefined, currency, countrySlug);
            const fromAmount = fromQuote.localPeriod ?? 0;
            const monthlyQuote = quoteMarketPackage(pkg.id, "monthly", undefined, currency, countrySlug);
            const showAnnualSave =
              billing === "annual" && (monthlyQuote.localPeriod ?? 0) > 0 && fromAmount > 0;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => selectPackage(pkg.id)}
                className={`card-panel relative flex flex-col p-3.5 text-left transition ${
                  active
                    ? "ring-2 ring-[var(--teal)] shadow-[0_12px_28px_rgba(15,143,154,0.12)]"
                    : "hover:border-[var(--teal)]"
                }`}
              >
                {pkg.popular ? (
                  <span className="absolute -top-2 right-2 rounded-full bg-[var(--orange)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                    Popular
                  </span>
                ) : null}
                <p className="display text-base font-extrabold leading-snug">{pkg.name}</p>
                <p className="mt-1.5 display text-xl font-extrabold text-[var(--ink)]">
                  {formatShown(fromAmount, fromQuote.localCurrency)}
                  <span className="ml-1 text-xs font-semibold text-[var(--steel)]">
                    /{billing === "annual" ? "yr" : "mo"}
                  </span>
                </p>
                {showAnnualSave ? (
                  <p className="mt-1 text-[11px] font-semibold text-[var(--teal-deep)]">
                    Equals{" "}
                    {formatShown(fromAmount / 12, fromQuote.localCurrency)}
                    /mo · save 2 months
                  </p>
                ) : null}
                <p className="mt-1 text-[11px] text-[var(--steel)]">{pkg.unitLimit}</p>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {QUOTE_PACKAGES.map((pkg) => (
            <Link
              key={pkg.id}
              href={`/demo?interest=${encodeURIComponent(pkg.name + " quote")}`}
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2 text-xs font-semibold text-[var(--navy)] transition hover:border-[var(--teal)]"
            >
              Quote · {pkg.name}
            </Link>
          ))}
        </div>
      </div>

      <div className="card-panel p-4 sm:p-5">
        <div className="grid gap-5 lg:grid-cols-[1fr_20rem] lg:items-start xl:grid-cols-[1.2fr_22rem]">
          <div>
            <h2 className="display text-lg font-extrabold sm:text-xl">
              2 · Capacity
              {atOnlineCap ? (
                <span className="ml-2 text-sm font-semibold text-[var(--orange-deep)]">
                  · need more? request a quote
                </span>
              ) : null}
            </h2>
            <p className="mt-1 text-xs text-[var(--steel)]">
              {selected.name} · {selected.unitLimit}
            </p>
            <div className="mt-4 space-y-5">
            {dims.users ? (
              <CapacitySlider
                label="Face users"
                value={qty.users}
                unit="users"
                min={USER_COUNT.min}
                max={USER_COUNT.max}
                onChange={setUsers}
                ariaLabel="Number of face users"
              />
            ) : null}

            {dims.codes ? (
              <CapacitySlider
                label="QR checkpoint codes"
                value={qty.codes}
                unit="codes"
                min={CODE_COUNT.min}
                max={CODE_COUNT.max}
                onChange={setCodes}
                ariaLabel="Number of QR codes"
              />
            ) : null}

            {dims.visitorSites ? (
              <CapacitySlider
                label="Visitor sites"
                value={qty.visitorSites}
                unit={qty.visitorSites === 1 ? "site" : "sites"}
                min={SITE_COUNT.min}
                max={SITE_COUNT.max}
                onChange={setVisitorSites}
                ariaLabel="Number of visitor sites"
              />
            ) : null}

            {dims.vehicleSites ? (
              <CapacitySlider
                label="CCTV cameras (per site)"
                value={qty.vehicleSites}
                unit={qty.vehicleSites === 1 ? "camera" : "cameras"}
                min={SITE_COUNT.min}
                max={SITE_COUNT.max}
                onChange={setVehicleSites}
                ariaLabel="Number of CCTV cameras per site"
              />
            ) : null}

            {!hasCapacity ? (
              <p className="rounded-md bg-[var(--mist)] px-3 py-2 text-sm text-[var(--steel)]">
                Scoped per engagement — request a quote.
              </p>
            ) : null}
            </div>
          </div>

          <aside className="rounded-xl border border-[var(--line)] bg-[linear-gradient(165deg,#ffffff_0%,#f3f8fb_100%)] p-4 lg:sticky lg:top-24">
            <p className="display text-base font-extrabold">3 · Subscription</p>
            <p className="mt-1 text-xs text-[var(--steel)]">{qtySummary(dims, qty)}</p>
            <p className="mt-2 inline-flex items-center gap-2 rounded-md border border-[var(--line)] bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--navy)]">
              {billing === "annual" ? "Annual billing" : "Monthly billing"}
              {billing === "annual" ? (
                <span className="rounded-full bg-[rgba(212,175,85,0.2)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--teal-deep)]">
                  2 months free
                </span>
              ) : null}
            </p>

            {quote.needsQuote || quote.usdPeriod == null || quote.inrPeriod == null ? (
              <p className="display mt-4 text-2xl font-extrabold">Custom quote</p>
            ) : (
              <>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-[var(--steel)]">
                  {billing === "annual"
                    ? `Annual · ${ANNUAL_MONTHS_CHARGED} mo billed`
                    : "Monthly"}{" "}
                  · {currency === "USD" ? "LUT" : "GST"}
                  {quote.localCurrency ? ` · ${quote.localCurrency}` : ""}
                </p>
                <p className="display text-3xl font-extrabold text-[var(--ink)]">
                  {formatShown(quote.localPeriod ?? 0, quote.localCurrency)}
                  <span className="ml-1 text-sm font-semibold text-[var(--steel)]">
                    /{billing === "annual" ? "yr" : "mo"}
                  </span>
                </p>
                {billing === "annual" ? (
                  <p className="mt-0.5 text-sm text-[var(--teal-deep)]">
                    ≈{" "}
                    {formatShown(
                      (quote.localPeriod ?? 0) / 12,
                      quote.localCurrency,
                    )}
                    /mo effective
                  </p>
                ) : null}
                <p className="mt-1.5 text-sm font-semibold text-[var(--navy)]">
                  + setup{" "}
                  {formatShown(quote.localSetup ?? 0, quote.localCurrency)}
                </p>
                {currency === "INR" && quote.inrGst != null && quote.inrGst > 0 ? (
                  <p className="mt-0.5 text-sm text-[var(--navy)]">
                    + GST {GST_PERCENT_LABEL} {formatINR(quote.inrGst)}
                  </p>
                ) : (
                  <p className="mt-0.5 text-sm text-[var(--navy)]">GST Nil (LUT)</p>
                )}
                <p className="mt-1.5 text-sm font-bold text-[var(--ink)]">
                  {quote.localCurrency === "INR"
                    ? `Due ${formatINR(quote.inrDue!)}`
                    : `Due ${formatShown((quote.localPeriod ?? 0) + (quote.localSetup ?? 0), quote.localCurrency)}`}
                </p>
                {quote.localCurrency !== "INR" ? (
                  <p className="mt-0.5 text-xs text-[var(--steel)]">
                    Razorpay collects {formatINR(quote.inrDue!)}
                  </p>
                ) : null}
              </>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <Link href={checkoutHref} className="btn-primary w-full text-center">
                {quote.needsQuote ? "Request quote" : "Subscribe"}
              </Link>
              <Link
                href={`/demo?interest=${encodeURIComponent(selected.name + " package")}`}
                className="btn-outline w-full text-center"
              >
                Request demo
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

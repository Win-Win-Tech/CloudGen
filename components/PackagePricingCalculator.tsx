"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  DEFAULT_PRICE_DISPLAY,
  PRICE_DISPLAY_OPTIONS,
  checkoutCurrencyForDisplay,
  formatPriceDisplay,
  isLocalDisplayCurrency,
  type PriceDisplayCode,
} from "@/lib/fxDisplay";
import {
  ANNUAL_MONTHS_CHARGED,
  CODE_STEPS,
  formatUSD,
  formatINR,
  GST_PERCENT_LABEL,
  packageDimensions,
  quotePackage,
  qtySummary,
  RATE_CARD,
  SOLUTION_PACKAGES,
  USER_STEPS,
  SITE_STEPS,
  usdToInr,
  type PackageBilling,
  type SolutionPackageId,
} from "@/lib/solutions";

const MODULE_IDS: SolutionPackageId[] = ["face", "qr-patrol", "visitor", "vehicle"];
const BUNDLE_IDS: SolutionPackageId[] = [
  "workforce-duo",
  "gate-duo",
  "site-ops",
];

const SHORT_NAME: Partial<Record<SolutionPackageId, string>> = {
  face: "Attendance",
  "qr-patrol": "Checkpoint",
  visitor: "Visitor",
  vehicle: "Vehicle",
  "workforce-duo": "Workforce Duo",
  "gate-duo": "Gate Duo",
  "site-ops": "Site Ops Suite",
};

const PAID_PACKAGES = SOLUTION_PACKAGES.filter((p) => !p.quoteOnly);
const QUOTE_PACKAGES = SOLUTION_PACKAGES.filter((p) => p.quoteOnly);

function stepIndex(steps: readonly number[], value: number) {
  const idx = steps.findIndex((s) => s === value);
  return idx >= 0 ? idx : 0;
}

function CapacitySlider({
  label,
  value,
  unit,
  index,
  max,
  steps,
  onIndexChange,
  ariaLabel,
}: {
  label: string;
  value: number;
  unit: string;
  index: number;
  max: number;
  steps: readonly number[];
  onIndexChange: (index: number) => void;
  ariaLabel: string;
}) {
  return (
    <label className="block">
      <div className="mb-3 flex items-end justify-between gap-3">
        <span className="text-sm font-semibold text-[var(--navy)]">{label}</span>
        <span className="display text-2xl font-extrabold">
          {value}
          <span className="ml-1 text-sm font-semibold text-[var(--steel)]">
            {unit}
          </span>
        </span>
      </div>
      <input
        className="range"
        type="range"
        min={0}
        max={max}
        step={1}
        value={index}
        onChange={(e) => onIndexChange(Number(e.target.value))}
        aria-label={ariaLabel}
      />
      <div className="mt-2 flex justify-between text-[11px] font-medium text-[var(--steel)]">
        {steps.map((n) => (
          <button
            key={n}
            type="button"
            className="hover:text-[var(--teal-deep)]"
            onClick={() => onIndexChange(stepIndex(steps, n))}
          >
            {n}
          </button>
        ))}
      </div>
    </label>
  );
}

function formatShown(usdAmount: number, display: PriceDisplayCode) {
  return formatPriceDisplay(usdAmount, display, formatUSD, formatINR, usdToInr);
}

function PackageGroup({
  title,
  subtitle,
  ids,
  packageId,
  billing,
  priceDisplay,
  currency,
  onSelect,
}: {
  title: string;
  subtitle: string;
  ids: SolutionPackageId[];
  packageId: SolutionPackageId;
  billing: PackageBilling;
  priceDisplay: PriceDisplayCode;
  currency: "USD" | "INR";
  onSelect: (id: SolutionPackageId) => void;
}) {
  const packages = ids
    .map((id) => PAID_PACKAGES.find((p) => p.id === id))
    .filter(Boolean);

  return (
    <div>
      <div className="mb-3">
        <h3 className="display text-base font-extrabold text-[var(--ink)] sm:text-lg">
          {title}
        </h3>
        <p className="mt-1 text-sm text-[var(--steel)]">{subtitle}</p>
      </div>
      <div
        className={`grid gap-3 sm:grid-cols-2 ${
          ids.length <= 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
        }`}
      >
        {packages.map((pkg) => {
          if (!pkg) return null;
          const active = packageId === pkg.id;
          const fromQuote = quotePackage(pkg.id, billing, undefined, currency);
          const fromUsd =
            fromQuote.usdPeriod ??
            (billing === "annual" ? pkg.usdAnnual : pkg.usdMonthly) ??
            0;
          const monthlyUsd = pkg.usdMonthly ?? 0;
          const showAnnualSave =
            billing === "annual" && monthlyUsd > 0 && fromUsd > 0;
          return (
            <button
              key={pkg.id}
              type="button"
              onClick={() => onSelect(pkg.id)}
              className={`relative flex h-full flex-col rounded-xl border bg-white p-4 text-left transition ${
                active
                  ? "border-[var(--teal)] shadow-[0_12px_28px_rgba(15,143,154,0.12)] ring-2 ring-[var(--teal)]"
                  : "border-[var(--line)] hover:border-[var(--teal)]"
              }`}
            >
              {pkg.popular ? (
                <span className="absolute -top-2 right-3 rounded-md bg-[var(--orange)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  Popular
                </span>
              ) : null}
              <p className="display text-lg font-extrabold leading-snug">
                {SHORT_NAME[pkg.id] ?? pkg.name}
              </p>
              <p className="mt-1.5 flex-1 text-sm leading-snug text-[var(--steel)]">
                {pkg.blurb}
              </p>
              <p className="display mt-3 text-2xl font-extrabold text-[var(--ink)]">
                {formatShown(fromUsd, priceDisplay)}
                <span className="ml-1 text-xs font-semibold text-[var(--steel)]">
                  /{billing === "annual" ? "yr" : "mo"}
                  {isLocalDisplayCurrency(priceDisplay) ? " · approx" : ""}
                </span>
              </p>
              {showAnnualSave ? (
                <p className="mt-1 text-xs font-semibold text-[var(--teal-deep)]">
                  Equals {formatShown(fromUsd / 12, priceDisplay)}/mo · save 2
                  months
                </p>
              ) : null}
              <p className="mt-2 text-xs font-medium text-[var(--navy)]">
                {pkg.unitLimit}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PackagePricingCalculator() {
  const [packageId, setPackageId] = useState<SolutionPackageId>("site-ops");
  const [billing, setBilling] = useState<PackageBilling>("annual");
  const [priceDisplay, setPriceDisplay] =
    useState<PriceDisplayCode>(DEFAULT_PRICE_DISPLAY);
  const [userIdx, setUserIdx] = useState(0);
  const [codeIdx, setCodeIdx] = useState(0);
  const [visitorSiteIdx, setVisitorSiteIdx] = useState(0);
  const [vehicleSiteIdx, setVehicleSiteIdx] = useState(0);

  const currency = checkoutCurrencyForDisplay(priceDisplay);
  const dims = packageDimensions(packageId);
  const qty = useMemo(
    () => ({
      users: USER_STEPS[userIdx] ?? RATE_CARD.faceUsersBase,
      codes: CODE_STEPS[codeIdx] ?? RATE_CARD.qrCodesBase,
      visitorSites: SITE_STEPS[visitorSiteIdx] ?? 1,
      vehicleSites: SITE_STEPS[vehicleSiteIdx] ?? 1,
    }),
    [userIdx, codeIdx, visitorSiteIdx, vehicleSiteIdx],
  );

  const quote = useMemo(
    () => quotePackage(packageId, billing, qty, currency),
    [packageId, billing, qty, currency],
  );

  const selected = quote.pkg;
  const hasCapacity =
    dims.users || dims.codes || dims.visitorSites || dims.vehicleSites;
  const atOnlineCap =
    (dims.users && userIdx === USER_STEPS.length - 1) ||
    (dims.codes && codeIdx === CODE_STEPS.length - 1) ||
    (dims.visitorSites && visitorSiteIdx === SITE_STEPS.length - 1) ||
    (dims.vehicleSites && vehicleSiteIdx === SITE_STEPS.length - 1);

  function selectPackage(id: SolutionPackageId) {
    setPackageId(id);
    setUserIdx(0);
    setCodeIdx(0);
    setVisitorSiteIdx(0);
    setVehicleSiteIdx(0);
  }

  const checkoutHref =
    !quote.needsQuote && quote.inrDue != null
      ? `/checkout?package=${packageId}&billing=${billing}&currency=${currency}&users=${qty.users}&codes=${qty.codes}&visitorSites=${qty.visitorSites}&vehicleSites=${qty.vehicleSites}`
      : `/demo?interest=${encodeURIComponent(selected.name + " quote")}`;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 rounded-xl border border-[var(--line)] bg-[linear-gradient(165deg,#ffffff_0%,#f4f8fb_100%)] p-5 sm:flex-row sm:items-end sm:justify-between">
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
              className={`rounded-md px-4 py-2.5 text-sm font-bold transition ${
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
              className={`rounded-md px-4 py-2.5 text-sm font-bold transition ${
                billing === "annual"
                  ? "bg-[var(--ink)] text-white shadow-sm"
                  : "text-[var(--steel)] hover:text-[var(--navy)]"
              }`}
              onClick={() => setBilling("annual")}
              aria-pressed={billing === "annual"}
            >
              Annual
              <span
                className={`ml-2 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  billing === "annual"
                    ? "bg-[#d4af55] text-[var(--ink)]"
                    : "bg-[var(--mist)] text-[var(--teal-deep)]"
                }`}
              >
                2 months free
              </span>
            </button>
          </div>
          <p className="mt-2 text-sm text-[var(--steel)]">
            {billing === "annual"
              ? `Pay for ${ANNUAL_MONTHS_CHARGED} months · get 12 months access`
              : "Billed every month · switch to Annual anytime"}
          </p>
        </div>

        <label className="block sm:min-w-[14rem]">
          <span className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--steel)]">
            Currency
          </span>
          <select
            className="input mt-2"
            value={priceDisplay}
            onChange={(e) =>
              setPriceDisplay(e.target.value as PriceDisplayCode)
            }
            aria-label="Price display currency"
          >
            {PRICE_DISPLAY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-8">
        <div>
          <h2 className="display text-xl font-extrabold sm:text-2xl">
            1 · Choose a product
          </h2>
          <p className="mt-1 text-sm text-[var(--steel)]">
            Single modules first — or pick a bundle if you need more than one.
          </p>
        </div>

        <PackageGroup
          title="Single modules"
          subtitle="Buy only what you need for one site function."
          ids={MODULE_IDS}
          packageId={packageId}
          billing={billing}
          priceDisplay={priceDisplay}
          currency={currency}
          onSelect={selectPackage}
        />

        <PackageGroup
          title="Bundles"
          subtitle="Combined stacks at a lower price than à-la-carte."
          ids={BUNDLE_IDS}
          packageId={packageId}
          billing={billing}
          priceDisplay={priceDisplay}
          currency={currency}
          onSelect={selectPackage}
        />

        <div>
          <p className="text-sm font-semibold text-[var(--navy)]">
            Quote-only products
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUOTE_PACKAGES.map((pkg) => (
              <Link
                key={pkg.id}
                href={`/demo?interest=${encodeURIComponent(pkg.name + " quote")}`}
                className="rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold text-[var(--navy)] transition hover:border-[var(--teal)]"
              >
                {pkg.name.replace("Smart Patrol ", "")} · request quote
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-white p-5 sm:p-6">
        <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
          <div>
            <h2 className="display text-xl font-extrabold sm:text-2xl">
              2 · Set capacity
              {atOnlineCap ? (
                <span className="ml-2 text-sm font-semibold text-[var(--orange-deep)]">
                  · need more? request a quote
                </span>
              ) : null}
            </h2>
            <p className="mt-1 text-sm text-[var(--steel)]">
              {selected.name} · {selected.unitLimit}
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--navy)]">
              {selected.highlights.slice(0, 4).map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-sm bg-[var(--teal)]" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-6 space-y-6">
              {dims.users ? (
                <CapacitySlider
                  label="Face users"
                  value={qty.users}
                  unit="users"
                  index={userIdx}
                  max={USER_STEPS.length - 1}
                  steps={USER_STEPS}
                  onIndexChange={setUserIdx}
                  ariaLabel="Number of face users"
                />
              ) : null}

              {dims.codes ? (
                <CapacitySlider
                  label="QR checkpoint codes"
                  value={qty.codes}
                  unit="codes"
                  index={codeIdx}
                  max={CODE_STEPS.length - 1}
                  steps={CODE_STEPS}
                  onIndexChange={setCodeIdx}
                  ariaLabel="Number of QR codes"
                />
              ) : null}

              {dims.visitorSites ? (
                <CapacitySlider
                  label="Visitor sites"
                  value={qty.visitorSites}
                  unit={qty.visitorSites === 1 ? "site" : "sites"}
                  index={visitorSiteIdx}
                  max={SITE_STEPS.length - 1}
                  steps={SITE_STEPS}
                  onIndexChange={setVisitorSiteIdx}
                  ariaLabel="Number of visitor sites"
                />
              ) : null}

              {dims.vehicleSites ? (
                <CapacitySlider
                  label="Vehicle sites"
                  value={qty.vehicleSites}
                  unit={qty.vehicleSites === 1 ? "site" : "sites"}
                  index={vehicleSiteIdx}
                  max={SITE_STEPS.length - 1}
                  steps={SITE_STEPS}
                  onIndexChange={setVehicleSiteIdx}
                  ariaLabel="Number of vehicle sites"
                />
              ) : null}

              {!hasCapacity ? (
                <p className="rounded-md bg-[var(--mist)] px-3 py-2 text-sm text-[var(--steel)]">
                  Scoped per engagement — request a quote.
                </p>
              ) : null}
            </div>
          </div>

          <aside className="rounded-xl border border-[var(--line)] bg-[linear-gradient(165deg,#ffffff_0%,#f3f8fb_100%)] p-5 lg:sticky lg:top-24">
            <p className="display text-lg font-extrabold">3 · Your subscription</p>
            <p className="mt-1 text-sm text-[var(--steel)]">
              {qtySummary(dims, qty)}
            </p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-md border border-[var(--line)] bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--navy)]">
              {billing === "annual" ? "Annual billing" : "Monthly billing"}
              {billing === "annual" ? (
                <span className="rounded-md bg-[rgba(212,175,85,0.2)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--teal-deep)]">
                  2 months free
                </span>
              ) : null}
            </p>

            {quote.needsQuote ||
            quote.usdPeriod == null ||
            quote.inrPeriod == null ? (
              <p className="display mt-5 text-2xl font-extrabold">
                Custom quote
              </p>
            ) : (
              <>
                <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-[var(--steel)]">
                  {billing === "annual"
                    ? `Annual · ${ANNUAL_MONTHS_CHARGED} mo billed`
                    : "Monthly"}{" "}
                  · {currency === "USD" ? "LUT" : "GST"}
                  {isLocalDisplayCurrency(priceDisplay)
                    ? ` · ${priceDisplay}`
                    : ""}
                </p>
                <p className="display text-4xl font-extrabold text-[var(--ink)]">
                  {formatShown(quote.usdPeriod, priceDisplay)}
                  <span className="ml-1 text-sm font-semibold text-[var(--steel)]">
                    /{billing === "annual" ? "yr" : "mo"}
                  </span>
                </p>
                {billing === "annual" ? (
                  <p className="mt-1 text-sm text-[var(--teal-deep)]">
                    ≈ {formatShown(quote.usdPeriod / 12, priceDisplay)}/mo
                    effective
                  </p>
                ) : null}
                {quote.usdListPeriod != null &&
                quote.usdListPeriod > quote.usdPeriod ? (
                  <p className="mt-1 text-sm text-[var(--steel)] line-through">
                    List {formatShown(quote.usdListPeriod, priceDisplay)}
                  </p>
                ) : null}
                <div className="mt-3 space-y-1 border-t border-[var(--line)] pt-3 text-sm text-[var(--navy)]">
                  <p className="font-semibold">
                    + setup {formatShown(quote.usdSetup!, priceDisplay)}
                  </p>
                  {currency === "INR" &&
                  quote.inrGst != null &&
                  quote.inrGst > 0 ? (
                    <p>
                      + GST {GST_PERCENT_LABEL} {formatINR(quote.inrGst)}
                    </p>
                  ) : (
                    <p>GST Nil (LUT)</p>
                  )}
                  <p className="font-bold text-[var(--ink)]">
                    Due {formatINR(quote.inrDue!)}
                  </p>
                </div>
              </>
            )}

            <div className="mt-5 flex flex-col gap-2">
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

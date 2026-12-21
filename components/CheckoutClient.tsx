"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { formatCountryMoney, quoteMarketPackage } from "@/lib/countryPricing";
import { getSeoCountry } from "@/lib/seoCountries";
import {
  BillingCycle,
  formatEUR,
  formatINR,
  PlanId,
  quotePlan,
} from "@/lib/pricing";
import { site } from "@/lib/site";
import {
  clampCount,
  CODE_COUNT,
  formatUSD,
  GST_PERCENT_LABEL,
  packageDimensions,
  qtySummary,
  SITE_COUNT,
  type PackageCurrency,
  SolutionPackageId,
  USER_COUNT,
} from "@/lib/solutions";

function CountSlider({
  label,
  value,
  unit,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="block">
      <div className="mb-2 flex items-end justify-between gap-3">
        <span className="text-sm font-semibold text-[var(--navy)]">{label}</span>
        <label className="flex items-center gap-2">
          <input
            className="input w-20 py-1 text-right display text-lg font-extrabold"
            type="number"
            min={min}
            max={max}
            step={1}
            value={value}
            onChange={(e) => onChange(clampCount(Number(e.target.value), min, max, value))}
            aria-label={`${label} count`}
          />
          <span className="text-xs font-semibold text-[var(--steel)]">{unit}</span>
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
        aria-label={label}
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

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: Record<string, unknown>) => void) => void;
    };
  }
}

type Props = {
  mode: "plan" | "package";
  initialPlan?: PlanId;
  initialPackage?: SolutionPackageId;
  initialGuards?: number;
  initialUsers?: number;
  initialCodes?: number;
  initialVisitorSites?: number;
  initialVehicleSites?: number;
  initialBilling: BillingCycle;
  initialCurrency?: PackageCurrency;
  initialCountry?: string;
  razorpayKeyId: string;
  razorpayReady: boolean;
};

function loadRazorpayScript() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutClient({
  mode,
  initialPlan = "pro",
  initialPackage = "site-ops",
  initialGuards = 8,
  initialUsers = 25,
  initialCodes = 20,
  initialVisitorSites = 1,
  initialVehicleSites = 1,
  initialBilling,
  initialCurrency = "INR",
  initialCountry = "india",
  razorpayKeyId,
  razorpayReady,
}: Props) {
  const [planId] = useState<PlanId>(initialPlan);
  const [packageId] = useState<SolutionPackageId>(initialPackage);
  const [guards, setGuards] = useState(initialGuards);
  const [users, setUsers] = useState(initialUsers);
  const [codes, setCodes] = useState(initialCodes);
  const [visitorSites, setVisitorSites] = useState(initialVisitorSites);
  const [vehicleSites, setVehicleSites] = useState(initialVehicleSites);
  const [billing] = useState<BillingCycle>(initialBilling);
  const dims = packageDimensions(packageId);
  const [currency, setCurrency] = useState<PackageCurrency>(initialCurrency);
  const [countrySlug] = useState(initialCountry);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [status, setStatus] = useState<"idle" | "paying" | "paid" | "error">("idle");
  const [message, setMessage] = useState("");

  const planQuote = useMemo(
    () => quotePlan(planId, guards, billing),
    [planId, guards, billing],
  );
  const packageQuote = useMemo(
    () =>
      quoteMarketPackage(
        packageId,
        billing,
        {
          users,
          codes,
          visitorSites,
          vehicleSites,
        },
        currency,
        countrySlug,
      ),
    [packageId, billing, users, codes, visitorSites, vehicleSites, currency, countrySlug],
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    if (mode === "package") {
      url.searchParams.set("users", String(users));
      url.searchParams.set("codes", String(codes));
      url.searchParams.set("visitorSites", String(visitorSites));
      url.searchParams.set("vehicleSites", String(vehicleSites));
    } else {
      url.searchParams.set("guards", String(guards));
    }
    window.history.replaceState(null, "", url);
  }, [mode, users, codes, visitorSites, vehicleSites, guards]);

  function formatLocal(amount: number | null | undefined) {
    if (amount == null) return "";
    const code = packageQuote.localCurrency;
    if (!code || code === "INR") return formatINR(amount);
    if (code === "USD") return formatUSD(amount);
    return formatCountryMoney(amount, code);
  }

  const summary =
    mode === "package"
      ? {
          title: packageQuote.pkg.name,
          subtitle: `${qtySummary(packageQuote.dims, packageQuote.qty)} · ${billing} · ${packageQuote.localCurrency || currency}`,
          periodInr: packageQuote.inrPeriod,
          setupInr: packageQuote.inrSetup,
          subtotalInr: packageQuote.inrSubtotal,
          gstInr: packageQuote.inrGst,
          payInr: packageQuote.inrDue,
          taxMode: packageQuote.taxMode,
          usdList:
            packageQuote.localPeriod != null
              ? `${formatLocal(packageQuote.localPeriod)} period` +
                (packageQuote.localSetup != null
                  ? ` + ${formatLocal(packageQuote.localSetup)} setup`
                  : "")
              : null,
          eurList: null as string | null,
          detail: packageQuote.needsQuote
            ? "This package requires a custom quote from sales."
            : countrySlug !== "india" || currency === "USD"
              ? `${packageQuote.localCurrency || "USD"} market price billed under LUT — GST nil. Razorpay collects the INR equivalent. Annual billing charges 10 months.`
              : "Domestic INR billing with 18% GST. Razorpay collects INR.",
          canPay: !packageQuote.needsQuote && Boolean(packageQuote.inrDue),
        }
      : {
          title: planQuote.plan.name,
          subtitle: `${guards} guards · ${billing}`,
          periodInr: planQuote.inrSubtotal,
          setupInr: null as number | null,
          subtotalInr: planQuote.inrSubtotal,
          gstInr: planQuote.inrGst,
          payInr: planQuote.inrDue,
          taxMode: "gst" as const,
          usdList: null as string | null,
          eurList: planQuote.needsQuote ? null : formatEUR(planQuote.eurDue!),
          detail:
            "EUR package pricing converted to INR; GST is added as a separate line before Razorpay payment.",
          canPay: !planQuote.needsQuote && Boolean(planQuote.inrDue),
        };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!summary.canPay || !summary.payInr) {
      setStatus("error");
      setMessage("This selection needs a custom quote. Please contact sales.");
      return;
    }

    setStatus("paying");
    setMessage("");

    try {
      const orderRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "package"
            ? {
                packageId,
                billing,
                currency,
                country: countrySlug,
                users,
                codes,
                visitorSites,
                vehicleSites,
                fullName,
                email,
                phone,
                organization,
              }
            : {
                planId,
                guards,
                billing,
                fullName,
                email,
                phone,
                organization,
              },
        ),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.error || "Could not create payment order");
      }

      if (orderData.mode === "demo") {
        setStatus("paid");
        setMessage(
          `Demo checkout recorded for ${summary.title}. Add live Razorpay keys in .env.local / Vercel to enable real payments. Reference: ${orderData.subscriptionId}`,
        );
        return;
      }

      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) {
        throw new Error("Unable to load Razorpay Checkout");
      }

      const rzp = new window.Razorpay({
        key: razorpayKeyId || orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: site.company,
        description: orderData.description || `${summary.title} · ${summary.subtitle}`,
        order_id: orderData.orderId,
        prefill: { name: fullName, email, contact: phone },
        theme: { color: "#0f8f9a" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              subscriptionId: orderData.subscriptionId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            setStatus("error");
            setMessage(verifyData.error || "Payment verification failed");
            return;
          }
          setStatus("paid");
          setMessage(
            `Payment successful. Subscription ${verifyData.subscriptionId} is active. Payment ID: ${verifyData.paymentId}`,
          );
        },
        modal: {
          ondismiss: () => {
            setStatus("idle");
            setMessage("Payment window closed. You can try again when ready.");
          },
        },
      });

      rzp.on("payment.failed", (response) => {
        const err = response.error as { description?: string } | undefined;
        setStatus("error");
        setMessage(err?.description || "Payment failed. Please try again.");
      });

      rzp.open();
      setStatus("idle");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Checkout failed");
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
      <aside className="card-panel h-fit p-6">
        <p className="eyebrow">Order summary</p>
        <h1 className="display mt-2 text-3xl font-extrabold">Checkout</h1>
        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--steel)]">
              {mode === "package" ? "Package" : "Plan"}
            </dt>
            <dd className="font-semibold">{summary.title}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--steel)]">Details</dt>
            <dd className="font-semibold capitalize text-right">{summary.subtitle}</dd>
          </div>
          {summary.canPay ? (
            <>
              {summary.usdList ? (
                <div className="flex justify-between gap-4 border-t border-[var(--line)] pt-3">
                  <dt className="text-[var(--steel)]">List ({packageQuote.localCurrency || "USD"})</dt>
                  <dd className="font-semibold">{summary.usdList}</dd>
                </div>
              ) : null}
              {summary.eurList ? (
                <div
                  className={`flex justify-between gap-4 ${
                    summary.usdList ? "" : "border-t border-[var(--line)] pt-3"
                  }`}
                >
                  <dt className="text-[var(--steel)]">List (EUR)</dt>
                  <dd className="font-semibold">{summary.eurList}</dd>
                </div>
              ) : null}
              {summary.periodInr != null ? (
                <div
                  className={`flex justify-between gap-4 ${
                    summary.usdList || summary.eurList
                      ? ""
                      : "border-t border-[var(--line)] pt-3"
                  }`}
                >
                  <dt className="text-[var(--steel)]">
                    {mode === "package" ? "Subscription" : "Subtotal"}
                  </dt>
                  <dd className="font-semibold">{formatINR(summary.periodInr)}</dd>
                </div>
              ) : null}
              {summary.setupInr != null ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--steel)]">Setup (one-time)</dt>
                  <dd className="font-semibold">{formatINR(summary.setupInr)}</dd>
                </div>
              ) : null}
              {summary.gstInr != null && summary.gstInr > 0 ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--steel)]">GST ({GST_PERCENT_LABEL})</dt>
                  <dd className="font-semibold">{formatINR(summary.gstInr)}</dd>
                </div>
              ) : mode === "package" && summary.canPay ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--steel)]">GST</dt>
                  <dd className="font-semibold">Nil (LUT)</dd>
                </div>
              ) : null}
              {mode === "package" && packageQuote.localCurrency && packageQuote.localCurrency !== "INR" ? (
                <div className="flex justify-between gap-4 border-t border-[var(--line)] pt-3">
                  <dt className="font-semibold text-[var(--ink)]">Market total</dt>
                  <dd className="display text-2xl font-extrabold text-[var(--teal-deep)]">
                    {formatLocal((packageQuote.localPeriod ?? 0) + (packageQuote.localSetup ?? 0))}
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4 border-t border-[var(--line)] pt-3">
                <dt className="font-semibold text-[var(--ink)]">Pay with Razorpay</dt>
                <dd className="display text-2xl font-extrabold text-[var(--teal-deep)]">
                  {formatINR(summary.payInr!)}
                </dd>
              </div>
            </>
          ) : null}
        </dl>
        {mode === "package" && packageQuote.localPeriod != null ? (
          <p className="mt-4 text-sm text-[var(--navy)]">
            Market price {formatLocal(packageQuote.localPeriod)}
            {billing === "annual" ? " for the year" : " per month"}
            {packageQuote.localSetup != null
              ? `, plus ${formatLocal(packageQuote.localSetup)} setup`
              : ""}
            . Annual billing charges 10 months, so the last 2 months are free.
          </p>
        ) : null}
        <div className="mt-5 space-y-4 border-t border-[var(--line)] pt-4">
          <div>
            <p className="text-sm font-semibold text-[var(--navy)]">Edit counts</p>
            <p className="mt-1 text-xs text-[var(--steel)]">
              Change the subscription counts here. The price updates before you pay.
            </p>
          </div>
          {mode === "package" ? (
            <>
              {dims.users ? (
                <CountSlider
                  label="Face users"
                  value={users}
                  unit="users"
                  min={USER_COUNT.min}
                  max={USER_COUNT.max}
                  onChange={setUsers}
                />
              ) : null}
              {dims.codes ? (
                <CountSlider
                  label="QR checkpoint codes"
                  value={codes}
                  unit="codes"
                  min={CODE_COUNT.min}
                  max={CODE_COUNT.max}
                  onChange={setCodes}
                />
              ) : null}
              {dims.visitorSites ? (
                <CountSlider
                  label="Visitor sites"
                  value={visitorSites}
                  unit={visitorSites === 1 ? "site" : "sites"}
                  min={SITE_COUNT.min}
                  max={SITE_COUNT.max}
                  onChange={setVisitorSites}
                />
              ) : null}
              {dims.vehicleSites ? (
                <CountSlider
                  label="CCTV cameras (per site)"
                  value={vehicleSites}
                  unit={vehicleSites === 1 ? "camera" : "cameras"}
                  min={SITE_COUNT.min}
                  max={SITE_COUNT.max}
                  onChange={setVehicleSites}
                />
              ) : null}
            </>
          ) : (
            <label className="block text-sm font-semibold">
              Guards
              <input
                className="input mt-1"
                type="number"
                min={1}
                max={100}
                value={guards}
                onChange={(e) =>
                  setGuards(Math.min(100, Math.max(1, Number(e.target.value) || 1)))
                }
              />
            </label>
          )}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-[var(--steel)]">
          {summary.detail} Online payments are processed securely by Razorpay for{" "}
          {site.company}.
        </p>
        {!razorpayReady ? (
          <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
            Live Razorpay keys are not set yet. Checkout will run in demo mode until
            you add <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> in
            `.env.local` (and Vercel env for production).
          </p>
        ) : (
          <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
            Razorpay is connected. You will be charged in INR via UPI / cards / netbanking.
          </p>
        )}
      </aside>

      <form className="card-panel space-y-4 p-6" onSubmit={onSubmit}>
        <p className="eyebrow">Billing details</p>
        <h2 className="display text-2xl font-bold">Subscriber information</h2>
        {mode === "package" ? (
          <div>
            <p className="text-sm font-semibold">Billing currency</p>
            {countrySlug === "india" ? (
              <>
                <div className="mt-2 inline-flex rounded-md border border-[var(--line)] bg-white p-1">
                  <button
                    type="button"
                    className={`rounded px-3 py-1.5 text-xs font-bold uppercase tracking-wide ${
                      currency === "USD"
                        ? "bg-[var(--teal-deep)] text-white"
                        : "text-[var(--steel)]"
                    }`}
                    onClick={() => setCurrency("USD")}
                  >
                    USD · LUT (0% GST)
                  </button>
                  <button
                    type="button"
                    className={`rounded px-3 py-1.5 text-xs font-bold uppercase tracking-wide ${
                      currency === "INR"
                        ? "bg-[var(--teal-deep)] text-white"
                        : "text-[var(--steel)]"
                    }`}
                    onClick={() => setCurrency("INR")}
                  >
                    INR · +18% GST
                  </button>
                </div>
                <p className="mt-2 text-xs text-[var(--steel)]">
                  Choose USD for the US list billed under LUT. Choose INR for domestic India billing with GST.
                </p>
              </>
            ) : (
              <p className="mt-2 text-xs text-[var(--steel)]">
                {getSeoCountry(countrySlug)?.name || countrySlug} prices are shown in {getSeoCountry(countrySlug)?.currencyHint || "the local currency"}. Razorpay collects the INR equivalent under LUT.
              </p>
            )}
          </div>
        ) : null}
        <label className="block text-sm font-semibold">
          Full name
          <input className="input mt-1" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </label>
        <label className="block text-sm font-semibold">
          Work email
          <input className="input mt-1" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm font-semibold">
          Mobile
          <input className="input mt-1" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <label className="block text-sm font-semibold">
          Organization
          <input className="input mt-1" required value={organization} onChange={(e) => setOrganization(e.target.value)} />
        </label>
        <button className="btn-primary w-full" type="submit" disabled={status === "paying" || !summary.canPay}>
          {status === "paying"
            ? "Preparing payment…"
            : `Pay ${summary.payInr ? formatINR(summary.payInr) : ""} with Razorpay`}
        </button>
        {message ? (
          <p
            className={`rounded-md px-3 py-2 text-sm ${
              status === "paid"
                ? "bg-emerald-50 text-emerald-900"
                : status === "error"
                  ? "bg-rose-50 text-rose-900"
                  : "bg-slate-50 text-slate-800"
            }`}
          >
            {message}
          </p>
        ) : null}
      </form>
    </div>
  );
}

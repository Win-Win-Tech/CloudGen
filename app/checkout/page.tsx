import type { Metadata } from "next";
import { CheckoutClient } from "@/components/CheckoutClient";
import { BillingCycle, PlanId } from "@/lib/pricing";
import { getRazorpayKeyId, razorpayConfigured } from "@/lib/razorpay";
import {
  clampCount,
  CODE_COUNT,
  normalizePackageCurrency,
  SITE_COUNT,
  SOLUTION_PACKAGES,
  SolutionPackageId,
  USER_COUNT,
} from "@/lib/solutions";

function requestedCount(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
) {
  if (raw == null || raw === "") return fallback;
  return clampCount(Number(raw), min, max, fallback);
}

export const metadata: Metadata = {
  title: "Checkout",
  description: "Subscribe to SmartPatrol and pay securely online with Razorpay.",
  robots: { index: false, follow: false },
};

const PACKAGE_IDS = SOLUTION_PACKAGES.map((p) => p.id);

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{
    plan?: string;
    package?: string;
    guards?: string;
    billing?: string;
    users?: string;
    codes?: string;
    sites?: string;
    visitorSites?: string;
    vehicleSites?: string;
    currency?: string;
    country?: string;
  }>;
}) {
  const params = await searchParams;
  const billing = (params.billing === "annual" ? "annual" : "monthly") as BillingCycle;
  const country = params.country || "india";
  const currency =
    country === "india" && params.currency?.toUpperCase() !== "USD"
      ? "INR"
      : normalizePackageCurrency(params.currency || (country === "india" ? "INR" : "USD"));
  const packageId = PACKAGE_IDS.includes(params.package as SolutionPackageId)
    ? (params.package as SolutionPackageId)
    : null;
  const plan = (["base", "pro", "gold"].includes(params.plan || "")
    ? params.plan
    : "pro") as PlanId;
  const guards = Math.min(100, Math.max(1, Number(params.guards || 8) || 8));
  const users = requestedCount(params.users, USER_COUNT.min, USER_COUNT.min, USER_COUNT.max);
  const codes = requestedCount(params.codes, CODE_COUNT.min, CODE_COUNT.min, CODE_COUNT.max);
  const sharedSites = requestedCount(params.sites, SITE_COUNT.min, SITE_COUNT.min, SITE_COUNT.max);
  const visitorSites = requestedCount(
    params.visitorSites,
    sharedSites,
    SITE_COUNT.min,
    SITE_COUNT.max,
  );
  const vehicleSites = requestedCount(
    params.vehicleSites,
    sharedSites,
    SITE_COUNT.min,
    SITE_COUNT.max,
  );

  return (
    <div className="shell py-8 pb-10">
      <CheckoutClient
        mode={packageId ? "package" : "plan"}
        initialPlan={plan}
        initialPackage={packageId || "site-ops"}
        initialGuards={guards}
        initialUsers={users}
        initialCodes={codes}
        initialVisitorSites={visitorSites}
        initialVehicleSites={vehicleSites}
        initialBilling={billing}
        initialCurrency={currency}
        initialCountry={country}
        razorpayKeyId={getRazorpayKeyId()}
        razorpayReady={razorpayConfigured()}
      />
    </div>
  );
}

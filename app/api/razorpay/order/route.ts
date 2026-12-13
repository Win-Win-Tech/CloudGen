import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";
import { quotePlan } from "@/lib/pricing";
import { getRazorpay, getRazorpayKeyId, razorpayConfigured } from "@/lib/razorpay";
import {
  applyGst,
  GST_PERCENT_LABEL,
  normalizePackageCurrency,
  PAID_PACKAGE_IDS,
  qtySummary,
  type SolutionPackageId,
} from "@/lib/solutions";
import { quoteMarketPackage } from "@/lib/countryPricing";
import { getSeoCountry } from "@/lib/seoCountries";

const schema = z.object({
  // Guard-count plans
  planId: z.enum(["base", "pro", "gold"]).optional(),
  guards: z.number().int().min(1).max(100).optional(),
  // USD-listed solution packages (charged in INR via Razorpay)
  packageId: z.enum(PAID_PACKAGE_IDS as [SolutionPackageId, ...SolutionPackageId[]]).optional(),
  users: z.number().int().min(1).max(500).optional(),
  codes: z.number().int().min(1).max(500).optional(),
  sites: z.number().int().min(1).max(50).optional(),
  visitorSites: z.number().int().min(1).max(50).optional(),
  vehicleSites: z.number().int().min(1).max(50).optional(),
  billing: z.enum(["monthly", "annual"]),
  currency: z.enum(["INR", "USD"]).optional().default("USD"),
  country: z.string().min(2).max(64).optional(),
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  organization: z.string().min(2),
  includeSetup: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    const subscriptionId = crypto.randomUUID();

    let amountInr: number;
    let amountEur: number | null = null;
    let amountUsd: number | null = null;
    let planKey: string;
    let guards = 0;
    let description: string;

    if (body.packageId) {
      const currency = normalizePackageCurrency(body.currency);
      const country = body.country && getSeoCountry(body.country) ? body.country : undefined;
      const quote = quoteMarketPackage(
        body.packageId as SolutionPackageId,
        body.billing,
        {
          users: body.users,
          codes: body.codes,
          sites: body.sites,
          visitorSites: body.visitorSites,
          vehicleSites: body.vehicleSites,
        },
        currency,
        country,
      );
      if (
        quote.needsQuote ||
        quote.inrDue == null ||
        quote.inrPeriod == null
      ) {
        return NextResponse.json(
          { error: "This package requires a custom quote" },
          { status: 400 },
        );
      }
      amountInr =
        body.includeSetup === false
          ? quote.taxMode === "gst"
            ? applyGst(quote.inrPeriod).total
            : quote.inrPeriod
          : quote.inrDue;
      amountUsd =
        body.includeSetup === false
          ? quote.usdPeriod
          : quote.usdPeriod != null && quote.usdSetup != null
            ? quote.usdPeriod + quote.usdSetup
            : quote.usdPeriod;
      planKey = `pkg:${body.packageId}`;
      description =
        quote.taxMode === "lut"
          ? `${quote.pkg.name} · ${qtySummary(quote.dims, quote.qty)} · ${body.billing} · ${quote.localCurrency || "USD"} · LUT (0% GST)`
          : `${quote.pkg.name} · ${qtySummary(quote.dims, quote.qty)} · ${body.billing} · INR · GST ${GST_PERCENT_LABEL}`;
      guards = quote.qty.users;
    } else if (body.planId && body.guards) {
      const quote = quotePlan(body.planId, body.guards, body.billing);
      if (quote.needsQuote || !quote.inrDue || !quote.eurDue) {
        return NextResponse.json(
          { error: "This selection requires a custom quote" },
          { status: 400 },
        );
      }
      amountInr = quote.inrDue;
      amountEur = quote.eurDue;
      planKey = body.planId;
      guards = body.guards;
      description = `${quote.plan.name} · ${body.guards} guards · ${body.billing} · incl. GST ${GST_PERCENT_LABEL}`;
    } else {
      return NextResponse.json(
        { error: "Provide either a guard plan or a solution package" },
        { status: 400 },
      );
    }

    const amountPaise = amountInr * 100;

    if (!razorpayConfigured()) {
      await sql(
        `INSERT INTO subscriptions
          (id, full_name, email, phone, organization, plan_id, guards, billing, amount_eur, amount_inr, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'demo')`,
        [
          subscriptionId,
          body.fullName,
          body.email,
          body.phone || null,
          body.organization,
          planKey,
          guards,
          body.billing,
          amountEur,
          amountInr,
        ],
      );
      return NextResponse.json({
        mode: "demo",
        subscriptionId,
        amount: amountPaise,
        currency: "INR",
        keyId: getRazorpayKeyId(),
        description,
      });
    }

    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: subscriptionId.slice(0, 40),
      notes: {
        planId: planKey,
        guards: String(guards),
        billing: body.billing,
        currency: body.packageId ? normalizePackageCurrency(body.currency) : "",
        country: body.country || "",
        taxMode: body.packageId
          ? body.country && body.country !== "india"
            ? "lut"
            : normalizePackageCurrency(body.currency) === "INR"
              ? "gst"
              : "lut"
          : "",
        organization: body.organization,
        eurDue: amountEur != null ? String(amountEur) : "",
        usdDue: amountUsd != null ? String(amountUsd) : "",
        description,
      },
    });

    await sql(
      `INSERT INTO subscriptions
        (id, full_name, email, phone, organization, plan_id, guards, billing, amount_eur, amount_inr, razorpay_order_id, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'created')`,
      [
        subscriptionId,
        body.fullName,
        body.email,
        body.phone || null,
        body.organization,
        planKey,
        guards,
        body.billing,
        amountEur,
        amountInr,
        order.id,
      ],
    );

    return NextResponse.json({
      mode: "live",
      subscriptionId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: getRazorpayKeyId(),
      description,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create order" },
      { status: 400 },
    );
  }
}

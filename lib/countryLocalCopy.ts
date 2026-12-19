import { countryStartingPrice } from "@/lib/countryPricing";
import {
  regionLabel,
  type SeoCountry,
  type SeoMacroRegion,
} from "@/lib/seoCountries";

export function countryPlace(country: SeoCountry) {
  return country.name === "United Kingdom" || country.name === "United States"
    ? `the ${country.name}`
    : country.name;
}

export function countryAudience(country: SeoCountry) {
  return country.adjective
    ? `${country.adjective} sites`
    : `sites in ${country.name}`;
}

function regionSiteMix(region: SeoMacroRegion) {
  switch (region) {
    case "india":
      return "security agencies, factories, societies, hospitals and campuses";
    case "apac":
      return "campuses, industrial parks, malls, hospitals and multi-site agencies";
    case "emea":
      return "compounds, commercial towers, gated communities, plants and facility teams";
    case "us":
      return "campuses, logistics yards, contractor crews and multi-site facility teams";
  }
}

function regionFirstPilot(region: SeoMacroRegion) {
  switch (region) {
    case "india":
      return "a single society, plant or agency beat";
    case "apac":
      return "one campus, mall or industrial site";
    case "emea":
      return "one compound, tower or plant gate";
    case "us":
      return "one campus, yard or contractor site";
  }
}

export function countryLocalBrief(country: SeoCountry, topic: string) {
  const primary = country.hubs[0] || country.name;
  const secondary = country.hubs[1] || primary;
  const extra = country.hubs.slice(2);
  const place = countryPlace(country);
  const extraLine = extra.length
    ? `After ${primary} and ${secondary}, the same playbook extends to ${extra.join(", ")}.`
    : `The first live roster is usually stood up in ${primary}, then copied to the next ${country.shortName} site.`;

  return {
    heading: `${topic} for ${countryAudience(country)}`,
    paragraphs: [
      `${topic} in ${place} is planned around ${country.hubs.join(", ")}. Supervisors in ${primary} need a live picture of who is on duty, which checkpoints were hit, and which visitors or vehicles crossed the gate.`,
      `${country.shortName} buyers usually start with ${regionFirstPilot(country.region)} in ${primary}. Typical sites are ${regionSiteMix(country.region)}. ${extraLine}`,
      `Published SmartPatrol packages for ${country.name} use ${country.currencyHint}. ${regionLabel(country.region)} demos map geofences, QR points, visitor hosts and ANPR lanes to the local SOP before the second site goes live.`,
    ],
  };
}

export function countrySolutionBrief(
  country: SeoCountry,
  topic: string,
  pillarSlug: string,
) {
  const brief = countryLocalBrief(country, topic);
  const price = countryStartingPrice(country.slug, pillarSlug);
  const primary = country.hubs[0] || country.name;
  const priceLine = price
    ? `${price.name} for ${country.name} starts at ${price.monthlyLabel}/mo or ${price.annualLabel}/yr, with the last 2 months free on annual billing.`
    : `${topic} for ${country.name} is quoted after a site walkthrough in ${primary}.`;
  return {
    heading: brief.heading,
    paragraphs: [...brief.paragraphs, priceLine],
  };
}

export function countryCctvFaqs(
  country: SeoCountry,
  faqs: Array<{ q: string; a: string }>,
) {
  const primary = country.hubs[0] || country.name;
  return [
    ...faqs.map((faq) => ({
      q: `${faq.q.replace(/\?$/, "")} in ${country.shortName}?`,
      a: `${faq.a} For ${country.name}, SOS routes are usually tested first on a ${primary} camera so the control room sees the alert path before more sites are added.`,
    })),
    {
      q: `Which ${country.shortName} sites should trial CCTV AI SOS first?`,
      a: `Start with one live camera covering ${country.hubs.slice(0, 3).join(", ") || country.name}. Keep the existing guard post, and use SOS alerts to shorten response time in ${countryPlace(country)}.`,
    },
  ];
}

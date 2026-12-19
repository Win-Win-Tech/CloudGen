import {
  countryLocalBrief,
  countrySolutionBrief,
} from "@/lib/countryLocalCopy";
import type { SeoCountry } from "@/lib/seoCountries";

export function CountryIndexCopy({
  country,
  topic,
  pillarSlug,
}: {
  country: SeoCountry;
  topic: string;
  pillarSlug?: string;
}) {
  const brief = pillarSlug
    ? countrySolutionBrief(country, topic, pillarSlug)
    : countryLocalBrief(country, topic);

  return (
    <section className="shell py-8">
      <h2 className="display text-2xl font-extrabold">{brief.heading}</h2>
      <div className="mt-3 max-w-3xl space-y-3 text-sm leading-relaxed text-[var(--steel)]">
        {brief.paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 64)}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}

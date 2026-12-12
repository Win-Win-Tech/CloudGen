import type { MetadataRoute } from "next";
import {
  listDailyBlogPosts,
  recentSynthesizedDailyBlogs,
} from "@/lib/dailyBlog";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCampaignPath,
  cctvAiCountryPath,
} from "@/lib/cctvAiCampaigns";
import { SEO_COUNTRIES } from "@/lib/seoCountries";
import { BLOG_POSTS, PRODUCT_PILLARS, absoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  // Marketing URLs only — keep utility pages (/demo/test, /register, /checkout) out of the sitemap
  const core: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/about"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/solutions"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/regions"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/industries"), lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: absoluteUrl("/testimonials"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/pricing"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/app"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/demo"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/blog"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/privacy"), lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    {
      url: absoluteUrl("/campaigns"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/campaigns/visitor-management"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/campaigns/anpr-boom-barrier"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/campaigns/face-biometric-attendance"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: absoluteUrl("/campaigns/qr-checkpoint-patrol"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: absoluteUrl("/campaigns/cctv-ai"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.86,
    },
  ];

  const pillars = PRODUCT_PILLARS.map((p) => ({
    url: absoluteUrl(`/solutions/${p.slug}`),
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.85,
  }));

  const solutionCountries = PRODUCT_PILLARS.flatMap((pillar) =>
    SEO_COUNTRIES.map((country) => ({
      url: absoluteUrl(`/solutions/${pillar.slug}/${country.slug}`),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  );

  const cctvAiCampaigns = CCTV_AI_CAMPAIGNS.map((campaign) => ({
    url: absoluteUrl(cctvAiCampaignPath(campaign.slug)),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.84,
  }));

  const cctvAiCountries = CCTV_AI_CAMPAIGNS.flatMap((campaign) =>
    SEO_COUNTRIES.map((country) => ({
      url: absoluteUrl(cctvAiCountryPath(campaign.slug, country.slug)),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.78,
    })),
  );

  const regions = SEO_COUNTRIES.map((c) => ({
    url: absoluteUrl(`/regions/${c.slug}`),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.82,
  }));

  const staticPosts = BLOG_POSTS.map((p) => ({
    url: absoluteUrl(`/blog/${p.slug}`),
    lastModified: new Date(p.date),
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const dailyRows = await listDailyBlogPosts(120).catch(() => []);
  const dailyFromDb = dailyRows.map((p) => ({
    url: absoluteUrl(`/blog/${p.slug}`),
    lastModified: new Date(p.date),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));
  const dailySynthesized = recentSynthesizedDailyBlogs(28).map((p) => ({
    url: absoluteUrl(`/blog/${p.slug}`),
    lastModified: new Date(p.date),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const seen = new Set<string>();
  const posts: MetadataRoute.Sitemap = [];
  for (const entry of [...dailyFromDb, ...dailySynthesized, ...staticPosts]) {
    if (seen.has(entry.url)) continue;
    seen.add(entry.url);
    posts.push(entry);
  }

  return [
    ...core,
    ...pillars,
    ...solutionCountries,
    ...cctvAiCampaigns,
    ...cctvAiCountries,
    ...regions,
    ...posts,
  ];
}

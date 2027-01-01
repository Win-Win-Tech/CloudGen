import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export type SeoIssue = {
  url: string;
  code: string;
  detail: string;
  autoFixed: boolean;
  objective:
    | "technical"
    | "indexing"
    | "international"
    | "content"
    | "performance"
    | "extra";
};

function attr(html: string, pattern: RegExp) {
  return html.match(pattern)?.[1]?.trim() || "";
}

async function fetchPage(url: string) {
  const res = await fetch(url, {
    method: "GET",
    redirect: "manual",
    cache: "no-store",
    headers: { "User-Agent": "CloudGenSeoPipeline/1.0" },
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text().catch(() => "");
  return { res, text };
}

export async function scanTechnicalUrls(urls: string[]): Promise<{
  scanned: number;
  issues: SeoIssue[];
}> {
  const issues: SeoIssue[] = [];
  const titles: Array<{ url: string; title: string }> = [];
  const unique = [...new Set(urls)];

  const robotsUrl = absoluteUrl("/robots.txt");
  const sitemapUrl = absoluteUrl("/sitemap.xml");
  try {
    const robots = await fetchPage(robotsUrl);
    if (robots.res.status !== 200) {
      issues.push({
        url: robotsUrl,
        code: "robots_http",
        detail: `robots.txt returned ${robots.res.status}`,
        autoFixed: false,
        objective: "technical",
      });
    } else if (!/sitemap:\s*\S*sitemap\.xml/i.test(robots.text)) {
      issues.push({
        url: robotsUrl,
        code: "robots_missing_sitemap",
        detail: "robots.txt does not advertise sitemap.xml",
        autoFixed: false,
        objective: "technical",
      });
    }
  } catch (err) {
    issues.push({
      url: robotsUrl,
      code: "robots_http",
      detail: err instanceof Error ? err.message : "robots.txt fetch failed",
      autoFixed: false,
      objective: "technical",
    });
  }

  const apexUrl = "https://cloudgentechnologies.com/";
  try {
    const apex = await fetchPage(apexUrl);
    const location = apex.res.headers.get("location") || "";
    const redirectedHome =
      apex.res.status >= 300 &&
      apex.res.status < 400 &&
      /https:\/\/www\.cloudgentechnologies\.com\/?$/i.test(location);
    if (!redirectedHome) {
      issues.push({
        url: apexUrl,
        code: "apex_not_canonical",
        detail:
          apex.res.status === 200
            ? "Apex host serves a duplicate of the www site instead of redirecting"
            : `Apex host returned ${apex.res.status} to ${location || "no Location"}`,
        autoFixed: false,
        objective: "technical",
      });
    }
  } catch (err) {
    issues.push({
      url: apexUrl,
      code: "apex_not_canonical",
      detail: err instanceof Error ? err.message : "Apex host check failed",
      autoFixed: false,
      objective: "technical",
    });
  }

  try {
    const sitemap = await fetchPage(sitemapUrl);
    if (sitemap.res.status !== 200 || !/<loc>/i.test(sitemap.text)) {
      issues.push({
        url: sitemapUrl,
        code: "sitemap_missing",
        detail: `sitemap.xml returned ${sitemap.res.status} or contained no URLs`,
        autoFixed: false,
        objective: "technical",
      });
    }
  } catch (err) {
    issues.push({
      url: sitemapUrl,
      code: "sitemap_missing",
      detail: err instanceof Error ? err.message : "sitemap fetch failed",
      autoFixed: false,
      objective: "technical",
    });
  }

  for (let i = 0; i < unique.length; i += 6) {
    const batch = unique.slice(i, i + 6);
    const pages = await Promise.all(
      batch.map(async (url) => {
        try {
          return { url, ...(await fetchPage(url)) };
        } catch (err) {
          return {
            url,
            res: null,
            text: "",
            error: err instanceof Error ? err.message : "fetch failed",
          };
        }
      }),
    );

    for (const page of pages) {
      if (!page.res) {
        issues.push({
          url: page.url,
          code: "http_error",
          detail: page.error || "fetch failed",
          autoFixed: false,
          objective: "technical",
        });
        continue;
      }
      if (page.res.status >= 300 && page.res.status < 400) {
        issues.push({
          url: page.url,
          code: "redirected",
          detail: `Redirected ${page.res.status} to ${page.res.headers.get("location") || "unknown"}`,
          autoFixed: false,
          objective: "technical",
        });
        continue;
      }
      if (page.res.status !== 200) {
        issues.push({
          url: page.url,
          code: "http_error",
          detail: `HTTP ${page.res.status}`,
          autoFixed: false,
          objective: "technical",
        });
        continue;
      }

      const html = page.text;
      const title = attr(html, /<title>([^<]*)<\/title>/i);
      const description =
        attr(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
        attr(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
      const canonical =
        attr(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ||
        attr(html, /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i);
      const robots = [
        attr(html, /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i),
        page.res.headers.get("x-robots-tag") || "",
      ]
        .join(",")
        .toLowerCase();
      const h1 = /<h1[\s>]/i.test(html);
      const og = /property=["']og:title["']/i.test(html);
      const jsonLd = /application\/ld\+json/i.test(html);
      const lang = attr(html, /<html[^>]+lang=["']([^"']+)["']/i);
      const hreflang = /hreflang=["'][^"']+["']/i.test(html);
      const pathname = new URL(page.url).pathname;
      const countryPath =
        /^\/regions\/[^/]+\/?$/.test(pathname) ||
        /^\/solutions\/[^/]+\/[^/]+\/?$/.test(pathname) ||
        /^\/campaigns\/cctv-ai\/[^/]+\/[^/]+\/?$/.test(pathname);
      if (title) titles.push({ url: page.url, title });

      if (!lang) {
        issues.push({
          url: page.url,
          code: "missing_html_lang",
          detail: "Missing html lang attribute",
          autoFixed: false,
          objective: "international",
        });
      }
      if (/\bnoindex\b/.test(robots)) {
        issues.push({
          url: page.url,
          code: "noindex",
          detail: "Indexable URL is marked noindex",
          autoFixed: false,
          objective: "technical",
        });
      }
      if (!canonical) {
        issues.push({
          url: page.url,
          code: "missing_canonical",
          detail: "No canonical tag",
          autoFixed: false,
          objective: "technical",
        });
      } else {
        try {
          const canonHost = new URL(canonical).hostname.replace(/^www\./, "");
          const siteHost = new URL(site.url).hostname.replace(/^www\./, "");
          const canonPath = new URL(canonical).pathname.replace(/\/+$/, "") || "/";
          const pagePath = new URL(page.url).pathname.replace(/\/+$/, "") || "/";
          if (canonHost !== siteHost || canonPath !== pagePath) {
            issues.push({
              url: page.url,
              code: "canonical_mismatch",
              detail: `Canonical points to ${canonical}`,
              autoFixed: false,
              objective: "technical",
            });
          }
        } catch {
          issues.push({
            url: page.url,
            code: "canonical_mismatch",
            detail: `Canonical is not a valid URL: ${canonical}`,
            autoFixed: false,
            objective: "technical",
          });
        }
      }
      if (!title || title.length < 15) {
        issues.push({
          url: page.url,
          code: "weak_title",
          detail: title ? `Title is short: ${title}` : "Missing title",
          autoFixed: false,
          objective: "content",
        });
      }
      if (!description || description.length < 50) {
        issues.push({
          url: page.url,
          code: "weak_description",
          detail: description
            ? "Meta description is shorter than 50 characters"
            : "Missing meta description",
          autoFixed: false,
          objective: "content",
        });
      }
      if (!h1) {
        issues.push({
          url: page.url,
          code: "missing_h1",
          detail: "No H1 on the page",
          autoFixed: false,
          objective: "content",
        });
      }
      if (!og) {
        issues.push({
          url: page.url,
          code: "missing_og",
          detail: "Missing Open Graph title",
          autoFixed: false,
          objective: "extra",
        });
      }
      if (!jsonLd) {
        issues.push({
          url: page.url,
          code: "missing_jsonld",
          detail: "No JSON-LD structured data found",
          autoFixed: false,
          objective: "extra",
        });
      }
      if (countryPath && !/\/usa-[^/]+\/?$/.test(pathname) && !hreflang) {
        issues.push({
          url: page.url,
          code: "missing_hreflang",
          detail: "Country page is missing hreflang alternates",
          autoFixed: false,
          objective: "international",
        });
      }
    }
  }

  issues.push(...findDuplicateTitles(titles));
  return { scanned: unique.length, issues };
}

export function findDuplicateTitles(
  pages: Array<{ url: string; title: string }>,
): SeoIssue[] {
  const byTitle = new Map<string, string[]>();
  for (const page of pages) {
    const key = page.title.trim().toLowerCase();
    if (!key) continue;
    const list = byTitle.get(key) || [];
    list.push(page.url);
    byTitle.set(key, list);
  }
  const issues: SeoIssue[] = [];
  for (const [title, urls] of byTitle) {
    if (urls.length < 2) continue;
    issues.push({
      url: urls[0]!,
      code: "duplicate_title",
      detail: `Title "${title}" is shared by ${urls.length} URLs`,
      autoFixed: false,
      objective: "content",
    });
  }
  return issues;
}

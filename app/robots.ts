import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/seo/indexnow-key"],
        disallow: [
          "/checkout",
          "/register",
          "/demo/test",
          "/crm",
          "/seo-dashboard",
          "/api/",
          "/seo-keyword-checklist.txt",
        ],
      },
      {
        userAgent: [
          "SemrushBot",
          "SiteAuditBot",
          "SemrushBot-SA",
          "SemrushBot-BA",
          "SemrushBot-SI",
          "SemrushBot-SWA",
          "SemrushBot-CT",
          "SplitSignalBot",
          "SemrushBot-OCOB",
        ],
        allow: ["/", "/api/seo/indexnow-key"],
        disallow: [
          "/checkout",
          "/register",
          "/demo/test",
          "/crm",
          "/seo-dashboard",
          "/api/",
          "/seo-keyword-checklist.txt",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: site.url.replace(/\/$/, ""),
  };
}

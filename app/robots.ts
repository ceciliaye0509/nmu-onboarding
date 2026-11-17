import type { MetadataRoute } from "next";

// This is an internal tool with test data, so search engines must not list it
// (Nov 17, Cecilia Ye). next.config.ts also sends X-Robots-Tag: noindex.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}

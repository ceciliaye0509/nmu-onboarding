import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // This repository lives below /Users/carmenliu, which has an unrelated
  // package-lock.json. Keep Next.js workspace and output tracing inside this app.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  turbopack: { root: projectRoot },
  outputFileTracingRoot: projectRoot,
  // Security headers (Nov 17, Cecilia Ye): other sites may not show this app
  // inside a frame (clickjacking), links don't send full addresses to other
  // sites, and search engines must not index it.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }];
  },
};

export default nextConfig;

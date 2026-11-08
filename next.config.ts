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
};

export default nextConfig;

import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // scripts/local/dev.mjs --start keeps its test build apart from the real one
  distDir: process.env.XOR_DIST_DIR || ".next",
  // The dev badge covers the Home button on phones. Error overlays still show.
  devIndicators: false,
  outputFileTracingRoot: path.join(__dirname, "../../"),
  transpilePackages: [
    "@xor/shared-types",
    "@xor/shared-utils",
    "@xor/api-client",
    "@xor/design-tokens",
  ],
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
    // Keep visited screens so tabs open at once. FreshOnReturn refreshes old copies.
    staleTimes: { dynamic: 300, static: 300 },
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;

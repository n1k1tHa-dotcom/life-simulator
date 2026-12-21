import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// GITHUB_PAGES=1 builds the static export that GitHub Pages hosts under
// https://<user>.github.io/life-simulator/. Without it, the normal server
// build (with API routes and D1 sync) is produced.
const isPages = process.env.GITHUB_PAGES === "1";
const pagesRepo = "life-simulator";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isPages
    ? {
        output: "export",
        basePath: `/${pagesRepo}`,
        trailingSlash: true,
        images: { unoptimized: true },
        env: {
          NEXT_PUBLIC_BASE_PATH: `/${pagesRepo}`,
          NEXT_PUBLIC_STATIC_SITE: "1",
          // No server of its own on Pages: accounts live on the freebuff.site
          // deploy, which allows this origin through CORS.
          NEXT_PUBLIC_API_BASE: "https://life-os-3mtfaa.freebuff.site",
        },
      }
    : {}),
};

// Gives `next dev` the same D1 binding the site uses, so account sync can be
// tested locally. The Pages export has no server, so it is skipped there.
if (!isPages) {
  void initOpenNextCloudflareForDev({ configPath: "./freebuff.wrangler.jsonc" });
}

export default nextConfig;

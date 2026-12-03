import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Gives `next dev` the same D1 binding the site uses, so account sync can be
// tested locally.
void initOpenNextCloudflareForDev({ configPath: "./freebuff.wrangler.jsonc" });

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;

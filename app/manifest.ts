import type { MetadataRoute } from "next";
import { withBase } from "@/lib/site";

// Fixed at build time, so it also works in the static GitHub Pages export.
export const dynamic = "force-static";

/** Served at <base>/manifest.webmanifest. Generated at build time so every
 *  icon and start url carries the right base path on GitHub Pages. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LIFE/OS — Life Simulator",
    short_name: "LIFE/OS",
    description: "Your life. Multiple possibilities. One decision at a time.",
    id: withBase("/"),
    start_url: withBase("/home/"),
    scope: withBase("/"),
    display: "standalone",
    orientation: "portrait",
    background_color: "#f1e8d8",
    theme_color: "#f1e8d8",
    categories: ["productivity", "lifestyle"],
    icons: [
      { src: withBase("/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: withBase("/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: withBase("/icon-maskable-192.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: withBase("/icon-maskable-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      { src: withBase("/icon.svg"), sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}

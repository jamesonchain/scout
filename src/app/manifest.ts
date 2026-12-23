import type { MetadataRoute } from "next";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";

/** Web app manifest: name, colors and icons for installs and home screens. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    // A stable identity, so a later change to start_url doesn't make a second app.
    id: "/",
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: routes.overview,
    scope: "/",
    display: "standalone",
    theme_color: "#F97316",
    background_color: "#09090b",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // Full bleed, with the S well inside the safe zone, so it also works masked.
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

import type { MetadataRoute } from "next";

// Lets a phone add Fiona Golf to its home screen like an app: its own icon, no browser bar.
// The opening screen uses the logo's own near-black, so the icon blends straight into it.
// theme_color matches the --surface token (dark, also #111111), like themeColor in layout.tsx.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fiona Golf",
    short_name: "Fiona Golf",
    description: "Golf scoring for friends: the yearly Fiona Cup on December 27, and every round in between.",
    start_url: "/",
    display: "standalone",
    background_color: "#111111",
    theme_color: "#111111",
    // A full square of the logo's near-black with the flamingo centered: no white edges.
    // The flamingo sits inside Android's safe zone, so the same picture works when trimmed to a circle.
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

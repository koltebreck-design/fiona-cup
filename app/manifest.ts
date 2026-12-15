import type { MetadataRoute } from "next";

// Lets a phone add Fiona Golf to its home screen like an app: its own icon, no browser bar.
// The opening screen uses the logo's own near-black, so the icon blends straight into it.
// theme_color matches the --surface token (dark, also #111111), like themeColor in layout.tsx.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fiona Golf",
    short_name: "FIONA", // the name under the icon on the home screen
    description: "Golf scoring for friends: the yearly Fiona Cup on December 27, and every round in between.",
    start_url: "/",
    display: "standalone",
    background_color: "#111111",
    theme_color: "#111111",
    // A full square of the logo's near-black with the green grass speckle and the flamingo centered
    // (a soft shadow under its line): no white edges. The flamingo sits inside Android's safe zone,
    // so the same picture works when trimmed to a circle. Android's Install button wants a 192 too.
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

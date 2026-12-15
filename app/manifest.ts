import type { MetadataRoute } from "next";

// Lets a phone add Fiona Golf to its home screen like an app: its own icon, no browser bar.
// The colors match the --surface token (dark), like themeColor in layout.tsx.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fiona Golf",
    short_name: "Fiona Golf",
    description: "Golf scoring for friends: the yearly Fiona Cup on December 27, and every round in between.",
    start_url: "/",
    display: "standalone",
    background_color: "#1A1D23",
    theme_color: "#1A1D23",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}

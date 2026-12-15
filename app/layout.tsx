import type { Metadata, Viewport } from "next";
import { DM_Sans, Jost, Manrope } from "next/font/google";
import "./tokens.css";
import "./globals.css";
import { SiteHeader } from "./components/site-header";
import { TabBar } from "./components/tab-bar";

// Titles, headings and player names
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-manrope",
});

// The thin wordmark: FIONA in all caps on Home and in the header, to match the logo's thin line
const jost = Jost({
  subsets: ["latin"],
  weight: ["200", "300", "400"],
  variable: "--font-jost",
});

// Body text, buttons, labels and every number
const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-dm-sans",
});

export const metadata: Metadata = {
  title: "Fiona Golf",
  description: "Golf scoring for friends: the yearly Fiona Cup on December 27, and every round in between.",
  appleWebApp: { title: "Fiona Golf", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  // Same value as the --surface token (dark), so the phone's top bar matches the app.
  themeColor: "#111111",
};

// Runs before the page paints: if this phone picked light mode last time,
// switch to it right away so the screen never flashes dark first.
const rememberTheme = `try{if(localStorage.getItem("fiona-theme")==="light"){document.documentElement.dataset.theme="light"}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${manrope.variable} ${dmSans.variable} ${jost.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: rememberTheme }} />
      </head>
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        {children}
        <TabBar />
      </body>
    </html>
  );
}

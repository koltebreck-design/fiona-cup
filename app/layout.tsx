import type { Metadata, Viewport } from "next";
import { DM_Sans, Jost, Manrope } from "next/font/google";
import "./tokens.css";
import "./globals.css";
import { Suspense } from "react";
import { GrassTexture } from "./components/grass-texture";
import { ProfileChip } from "./components/profile-chip";
import { SiteHeader, SiteHeaderView } from "./components/site-header";
import { Splash } from "./components/splash";
import { TabBar, TabBarView, PlayButton } from "./components/tab-bar";
import { PlayTarget } from "./components/play-target";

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
  appleWebApp: {
    capable: true,
    title: "FIONA", // the name under the icon on an iPhone home screen
    statusBarStyle: "black",
    // iPhone launch screens (public/splash/): the flamingo on the app background, so opening
    // the app from the home screen never flashes white. One image per iPhone screen size.
    startupImage: [
      { url: "/splash/1320x2868.png", media: "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/1290x2796.png", media: "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/1206x2622.png", media: "(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/1179x2556.png", media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/1284x2778.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/1170x2532.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/1125x2436.png", media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/1242x2688.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/828x1792.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/750x1334.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
    ],
  },
};

export const viewport: Viewport = {
  // Same value as the --surface token (dark), so the phone's top bar matches the app.
  themeColor: "#111111",
};

// Runs before the page paints: if this phone picked light mode last time,
// switch to it right away so the screen never flashes dark first. Also shows the
// splash screen only once per visit (sessionStorage is cleared when the app is closed).
// And keeps Android Chrome's install offer for the Install page's button (/install), which may
// arrive before that page is ready; this also stops Chrome's own install bar popping up elsewhere.
const rememberTheme = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__fionaInstall=e});try{if(localStorage.getItem("fiona-theme")==="light"){document.documentElement.dataset.theme="light"}}catch(e){}try{if(sessionStorage.getItem("fiona-splash")){document.documentElement.dataset.splash="seen"}else{sessionStorage.setItem("fiona-splash","1")}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  const profile = (
    <Suspense fallback={null}>
      <ProfileChip />
    </Suspense>
  );
  const play = (
    <Suspense fallback={<PlayButton href="/setup?new=1" />}>
      <PlayTarget />
    </Suspense>
  );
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
        <GrassTexture />
        <Splash />
        {/* The header and menu read the page's address. On a page whose address is only known
            on request (like /people/<id>) that waits, so the plain header and menu show first. */}
        <Suspense fallback={<SiteHeaderView profile={profile} />}>
          <SiteHeader profile={profile} />
        </Suspense>
        {children}
        <Suspense fallback={<TabBarView play={play} pathname="" />}>
          <TabBar play={play} />
        </Suspense>
      </body>
    </html>
  );
}

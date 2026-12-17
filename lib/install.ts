// Which screen the Install page (/install) shows on this phone. Apple lets no website add
// itself to an iPhone's home screen, so iPhones get the steps; Android's Chrome offers a real
// Install button; links opened inside another app's own browser go to Safari first.
export type InstallView =
  | "installed" // opened from the home screen already: go straight into the app
  | "iphone" // Safari (or another iPhone browser that can add to the home screen)
  | "iphone-in-app" // inside Instagram, Facebook, ...: can't add from here
  | "android"
  | "other"; // a computer, or a phone we don't know

// Apps that open links in their own browser on an iPhone.
const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|Twitter|TikTok|musical_ly|Line\/|GSA\/|Pinterest|WhatsApp/i;

export function installView(userAgent: string, standalone: boolean): InstallView {
  if (standalone) return "installed";
  const ua = userAgent;
  // iPads ask for the desktop site and say "Macintosh"; the touch check is done by the caller.
  const iphone = /iPhone|iPad|iPod/.test(ua);
  if (iphone) {
    // A plain app web view leaves "Safari" out of its name.
    if (IN_APP.test(ua) || !/Safari\//.test(ua)) return "iphone-in-app";
    return "iphone";
  }
  if (/Android/.test(ua)) return "android";
  return "other";
}

/**
 * The iPhone steps in today's Safari, in order, listed under the video on the Install page
 * (public/install-iphone.mp4, a real screen recording with the same five steps).
 */
export const IPHONE_STEPS = [
  { title: "Tap the menu button", detail: "The three lines at the left of the address bar. On an older iPhone, tap Share at the bottom and skip to step 3." },
  { title: "Tap Share", detail: "In the menu that pops up." },
  { title: "Tap View More", detail: "The arrow at the end of the bottom row." },
  { title: "Tap Add to Home Screen", detail: "In the list that opens." },
  { title: "Tap Add", detail: "Top right. Keep the name FIONA." },
] as const;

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
 * The iPhone steps in today's Safari, in order. They play by themselves: `ms` is how long each
 * stays up, enough to read it and find the button (longer words, longer stay).
 */
export const IPHONE_STEPS = [
  { title: "Tap ☰ at the left of the address bar", detail: "On an older iPhone, tap Share (the square with an arrow) at the bottom, then skip to step 3.", ms: 6500 },
  { title: "Tap Share", detail: "In the menu that slides up.", ms: 4000 },
  { title: "Scroll down and tap Add to Home Screen", detail: "It's further down the list, under the apps and contacts.", ms: 6000 },
  { title: "Tap Add", detail: "Top right. FIONA is now on your home screen, with its own icon.", ms: 5000 },
] as const;

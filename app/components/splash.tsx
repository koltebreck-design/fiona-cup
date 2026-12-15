import { delay, GlowIcon, type GlowIconName } from "./glow-icons";
import { LogoMark } from "./logo-badge";
import { SplashSkip } from "./splash-skip";

// The launch screen, shown once each time the app is opened (the script in app/layout.tsx
// marks it seen for the rest of the visit):
//   1. The flamingo draws itself in and FIONA rises under it.
//   2. It melts into a run of headlines, one per game, each with its glowing icon.
//      Each headline morphs into the next: it blurs and grows away while the next one
//      sharpens in from the same spot.
//   3. The screen fades away to the app. "Skip" (or the end) gets you straight in.
// Pure CSS timing (app/globals.css), so it starts from the very first paint. Phones set
// to reduce motion get a short, still version with no headlines.

/** When the headlines start, how far apart they are, and when the splash leaves (ms). */
const START = 2000;
const STEP = 1300;

const HEADLINES: Array<{ icon: GlowIconName; kicker: string; title: string; line: string }> = [
  { icon: "cup", kicker: "Every December 27", title: "The Fiona Cup", line: "Lowest net takes the Cup." },
  { icon: "fiona", kicker: "The one nobody wants", title: "Carry Fiona", line: "Highest net takes her home for a year." },
  { icon: "beer", kicker: "Side game", title: "Beer Putt", line: "Call it. Sink it in two or buy the round." },
  { icon: "skins", kicker: "Side game", title: "Skins", line: "Win a hole outright. Ties carry over." },
  { icon: "pin", kicker: "Side game", title: "Closest to the Pin", line: "Stick it on the par 3s." },
  { icon: "snake", kicker: "Side game", title: "The Snake", line: "Three-putt and it's yours." },
  { icon: "nassau", kicker: "Side game", title: "Nassau", line: "Front, back, overall. Best ball wins." },
];

export const SPLASH_END = START + HEADLINES.length * STEP + 350;

export function Splash() {
  return (
    // Always dark (like the phone's launch picture), so the neon glows in either theme.
    <div data-theme="dark" className="splash fixed inset-0 z-50 bg-surface text-ink" style={delay(SPLASH_END)}>
      <div aria-hidden className="splash-intro absolute inset-0 flex flex-col items-center justify-center gap-6" style={delay(START - 250)}>
        <LogoMark size={176} decorative draw />
        <div className="flex flex-col items-center gap-1">
          <span className="splash-rise wordmark-xl text-ink">Fiona</span>
          <span className="splash-rise splash-late wordmark text-ink-muted">Golf</span>
        </div>
      </div>
      {HEADLINES.map((h, i) => (
        <div
          key={h.title}
          aria-hidden
          className="splash-headline absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center"
          style={delay(START + i * STEP)}
        >
          <GlowIcon name={h.icon} size={112} draw />
          <span className="wordmark text-ink-muted">{h.kicker}</span>
          <span className="title">{h.title}</span>
          <span className="body text-ink-muted">{h.line}</span>
        </div>
      ))}
      <SplashSkip />
    </div>
  );
}

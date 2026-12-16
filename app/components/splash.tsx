import type { CSSProperties } from "react";
import { delay, GlowIcon, type GlowIconName } from "./glow-icons";
import { LogoMark } from "./logo-badge";
import { SplashSkip } from "./splash-skip";

// The launch screen, shown once each time the app is opened (the script in app/layout.tsx
// marks it seen for the rest of the visit):
//   1. The flamingo draws itself in and FIONA rises under it.
//   2. It melts into a run of headlines, one per game, each with its glowing icon, slow
//      enough for anyone to read. Each headline morphs into the next.
//   3. As a headline ends, its icon shrinks and flies up to its seat in a ring of seven,
//      like the rim of a golf hole. One more seat fills with every game.
//   4. Finale: the full ring glides to the middle, grows and makes one slow turn while the
//      flamingo draws itself in the centre. Then it all melts away into the app.
// "Skip" gets you straight in. Pure CSS timing (app/globals.css), so it starts from the
// very first paint. Phones set to reduce motion get a short, still version.

/** When the headlines start and how long each one stays (ms). STEP is the reading pace.
 * The intro (flamingo and FIONA) takes its time; the headlines, icons and finale run 25%
 * faster than they used to (every time 0.8 of the old one, here and in app/globals.css). */
const START = 1800;
const STEP = 2280;
/** How far into its headline an icon leaves for the ring (ms). */
const DOCK_AT = STEP - 208;
/** The ring's radius when docked (px). */
const RING = 80;

const HEADLINES: Array<{ icon: GlowIconName; kicker: string; title: string; line: string }> = [
  { icon: "cup", kicker: "Every December 27", title: "The Fiona Cup", line: "Lowest net takes the Cup." },
  { icon: "fiona", kicker: "The one nobody wants", title: "Carry Fiona", line: "Highest net takes her home for a year." },
  { icon: "beer", kicker: "Side game", title: "Beer Putt", line: "Call it. Sink it in two or buy the round." },
  { icon: "skins", kicker: "Side game", title: "Skins", line: "Win a hole outright. Ties carry over." },
  { icon: "pin", kicker: "Side game", title: "Closest to the Pin", line: "Stick it on the par 3s." },
  { icon: "snake", kicker: "Side game", title: "The Snake", line: "Three-putt and it's yours." },
  { icon: "nassau", kicker: "Side game", title: "Nassau", line: "Front, back, overall. Best ball wins." },
];

/** The ring is full and the finale starts. */
const FINALE = START + HEADLINES.length * STEP + 360;
export const SPLASH_END = FINALE + 2640;

/** Where icon i sits on the ring: seven seats evenly around, the first at the top. */
function seat(i: number) {
  const angle = (i * 2 * Math.PI) / HEADLINES.length;
  return {
    "--x": `${Math.round(RING * Math.sin(angle))}px`,
    "--y": `${Math.round(-RING * Math.cos(angle))}px`,
  };
}

export function Splash() {
  return (
    // Always dark (like the phone's launch picture), so the neon glows in either theme.
    <div data-theme="dark" className="splash fixed inset-0 z-50 overflow-hidden bg-surface text-ink" style={{ ...delay(SPLASH_END), "--step": `${STEP}ms` } as CSSProperties}>
      <div aria-hidden className="splash-intro absolute inset-0 flex flex-col items-center justify-center gap-6" style={delay(START - 230)}>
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
          className="splash-headline absolute inset-x-0 flex flex-col items-center gap-4 px-6 text-center"
          style={delay(START + i * STEP)}
        >
          <span className="wordmark text-ink-muted">{h.kicker}</span>
          <span className="title">{h.title}</span>
          <span className="body text-ink-muted">{h.line}</span>
        </div>
      ))}
      {/* The icons: each one appears with its headline, then docks into the ring. */}
      <div aria-hidden className="splash-stage absolute inset-0" style={delay(FINALE)}>
        {HEADLINES.map((h, i) => (
          <div
            key={h.icon}
            className="splash-icon absolute"
            style={{ ...delay(START + i * STEP), ...seat(i), "--dock": `${START + i * STEP + DOCK_AT}ms` } as CSSProperties}
          >
            <GlowIcon name={h.icon} size={112} draw />
          </div>
        ))}
      </div>
      <div aria-hidden className="splash-finale absolute inset-0 flex items-center justify-center" style={delay(FINALE + 540)}>
        <LogoMark size={104} decorative draw />
      </div>
      <SplashSkip />
    </div>
  );
}

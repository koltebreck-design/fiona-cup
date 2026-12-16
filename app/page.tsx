import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { championRibbon, type RibbonYear } from "@/lib/champions";
import { supabaseServer } from "@/lib/supabase/server";
import { LogoMark } from "./components/logo-badge";
import { ProfileChip } from "./components/profile-chip";
import { Page } from "./components/ui/page-shell";

// The row of tiles low on Home, just above the menu. `aria` is the full name a screen reader
// says. Icons are 24-unit line drawings in the aqua gradient.
const MORE = [
  { href: "/results", label: "Scorecards", aria: "Scorecards: every round played", icon: "M4 3h16v18H4zM10 16V7l5 2.5-5 2.5M7 17h10" },
  { href: "/hall", label: "Hall", aria: "Hall of Fame and Shame", icon: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6M10 17h4" },
  { href: "/people", label: "People", aria: "People: find friends and see their profiles", icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3 5.5" },
  { href: "/share", label: "Share", aria: "Share the app", icon: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2M18 14h2v2M14 18h2v2M18 18h2v2" },
];

export default function Home() {
  return (
    <Page>
      {/* Your picture sits top right, the same spot as on every other screen. */}
      <div className="-mb-6 flex min-h-tap items-center justify-end">
        <Suspense fallback={null}>
          <ProfileChip />
        </Suspense>
      </div>
      <Hero />

      {/* The champions ribbon in the space below the wordmark, then the tiles low on the screen,
          just above the menu. */}
      <div className="flex flex-1 flex-col pb-6">
        <div className="flex flex-1 items-center py-6">
          <Suspense fallback={null}>
            <ChampionsRibbon />
          </Suspense>
        </div>
        <nav aria-label="More" className="flex justify-around">
          {/* The icons' aqua gradient (mint to sky), drawn once and shared by all four. */}
          <svg aria-hidden width="0" height="0" className="absolute">
            <defs>
              <linearGradient id="home-icon-aqua" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" className="aqua-from" />
                <stop offset="1" className="aqua-to" />
              </linearGradient>
            </defs>
          </svg>
          {MORE.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              aria-label={m.aria}
              className="flex min-h-tap flex-1 flex-col items-center gap-2 rounded-control py-2"
            >
              {/* A round tile of the app's clear glass with a soft shine across the top, and the
                  line icon in the aqua gradient. */}
              <span className="glass glass-shine grid h-tap-big w-tap-big place-items-center rounded-full border border-line">
                <svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="url(#home-icon-aqua)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={m.icon} />
                </svg>
              </span>
              <span className="label whitespace-nowrap text-ink-muted">{m.label}</span>
            </Link>
          ))}
        </nav>
      </div>

    </Page>
  );
}

/**
 * The top of Home: the flamingo on the app background, then the thin wordmark:
 * FIONA in big thin capitals with GOLF under it (words, not a button).
 * Home shows no other words or buttons: joining a round lives on Score and Board.
 */
function Hero() {
  return (
    <section className="flex flex-col items-center gap-4 text-center">
      <LogoMark size={176} className="float-logo" />
      <h1 className="flex flex-col items-center gap-2">
        <span className="wordmark-xl float-text">Fiona</span>
        <span className="wordmark float-text">Golf</span>
      </h1>
    </section>
  );
}

/**
 * Past Fiona Cup champions in one quiet line under the wordmark: the year in gold over the
 * first name in the thin wordmark letters, the newest at full brightness, and the Cup still to
 * come as "· · ·". It glides slowly right to left without end, both edges fading out. On a phone
 * that asks for reduced motion it stands still instead, with the newest champion in the middle.
 * Taps through to the Hall of Fame. Before the first Cup is won it shows nothing.
 */
async function ChampionsRibbon() {
  await cookies(); // read on every visit, so a new champion shows straight away
  let rows: { year: number; player_name: string }[] = [];
  try {
    const res = await supabaseServer().from("cup_winners").select("year, player_name");
    if (!res.error) rows = res.data ?? [];
  } catch {
    // Home stays quiet if the database doesn't answer.
  }
  const all = championRibbon(rows, 100);
  if (all.length === 0) return null;
  const still = championRibbon(rows);
  const latest = still.findIndex((y) => y.latest);
  const column = (y: RibbonYear, key: string | number = y.year) => (
    <div key={key} className={`flex shrink-0 flex-col items-center gap-1 ${y.latest ? "" : "opacity-50"}`}>
      <span className="label engraved text-amber-ink">{y.short}</span>
      <span className="wordmark-sm whitespace-nowrap">{y.names ?? "· · ·"}</span>
    </div>
  );
  // The scrolling strip: every year (repeated so it is always wider than the screen), then the
  // same again, so sliding it exactly half its width loops without a seam.
  const half = Array.from({ length: Math.max(1, Math.ceil(8 / all.length)) }, () => all).flat();
  const speed = { "--ribbon-count": half.length } as React.CSSProperties;
  return (
    <Link
      href="/hall"
      aria-label={`Cup champions: ${all.filter((y) => y.names).map((y) => `${y.year} ${y.names}`).join(", ")}. Opens the Hall of Fame.`}
      className="flex min-h-tap w-full flex-col items-center gap-3 rounded-control py-2"
    >
      <div aria-hidden className="ribbon-fade ribbon-moving w-full overflow-hidden">
        <div className="ribbon-ticker" style={speed}>
          {[...half, ...half].map((y, i) => column(y, i))}
        </div>
      </div>
      {/* Reduced motion: three parts so the newest champion is dead centre, older years to its
          left, the Cup to come to its right. */}
      <div aria-hidden className="ribbon-fade ribbon-still w-full gap-6 overflow-hidden">
        <div className="flex justify-end gap-6 overflow-hidden">{still.slice(0, latest).map((y) => column(y))}</div>
        {column(still[latest])}
        <div className="flex justify-start gap-6 overflow-hidden">{still.slice(latest + 1).map((y) => column(y))}</div>
      </div>
      <span aria-hidden className="label engraved text-ink-muted">Cup champions</span>
    </Link>
  );
}

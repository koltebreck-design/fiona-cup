import type { ReactNode } from "react";
import type { RowTag } from "@/lib/side-game-tags";

// Tags and chips: 6px corners. "fiona" is pink and only for the Fiona spot.
// Leaderboard tags each have their own color, plus an icon and a word.
type Tone = "fiona" | "accent" | "neutral" | "amber" | "barTab" | "skins" | "pin" | "snake" | "hustler" | "go";

// Every tag is an outline: a thin line and the word in the tag's own color (in light mode the
// word is dark on a light tint of that color, so it stays readable). Styles in app/globals.css.
const tones: Record<Tone, string> = {
  fiona: "tag-outline tag-fiona",
  accent: "border border-accent text-accent-ink",
  neutral: "border border-line-strong text-ink-muted",
  amber: "tag-outline tag-amber",
  barTab: "tag-outline tag-bar-tab",
  skins: "tag-outline tag-skins",
  pin: "tag-outline tag-pin",
  snake: "tag-outline tag-snake",
  hustler: "tag-outline tag-hustler",
  go: "border border-go text-go",
};

export function Tag({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-tag px-2 caption font-bold uppercase ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function FionaTag() {
  return (
    <Tag tone="fiona">
      <FlamingoMark />
      Fiona
    </Tag>
  );
}

export function CupTag() {
  return (
    <Tag tone="amber">
      <CupMark />
      Cup
    </Tag>
  );
}

/** Beer Putt: whoever owes the most beers is running the bar tab. */
export function BarTabTag() {
  return (
    <Tag tone="barTab">
      <MugMark />
      Bar tab
    </Tag>
  );
}

/** Skins: has won the most skins. */
export function SkinDealerTag() {
  return (
    <Tag tone="skins">
      <Mark d="M8 1.5 13 8l-5 6.5L3 8 8 1.5Z" />
      Skin dealer
    </Tag>
  );
}

/** Closest to the Pin: closest on the most par 3s. */
export function SniperTag() {
  return (
    <Tag tone="pin">
      <Mark d="M8 1v3M8 12v3M1 8h3M12 8h3M8 3.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z" />
      Sniper
    </Tag>
  );
}

/** Snake: holding the Snake (last to three-putt). */
export function SnakebitTag() {
  return (
    <Tag tone="snake">
      <Mark d="M12.5 3C10 1.7 5 2.5 5 5s7.5 1.5 7.5 4.5S8.5 14 3.5 12.5" />
      Snakebit
    </Tag>
  );
}

/** Nassau: on the team that is up overall in its match. */
export function HustlerTag() {
  return (
    <Tag tone="hustler">
      <Mark d="M1.5 11.5 6 7l3 3 5.5-5.5M10.5 4.5h4v4" />
      Hustler
    </Tag>
  );
}

/** Every tag a leaderboard row has earned, in a fixed order. */
export function RowTags({ tags }: { tags: RowTag[] }) {
  const one: Record<RowTag, ReactNode> = {
    cup: <CupTag key="cup" />,
    fiona: <FionaTag key="fiona" />,
    barTab: <BarTabTag key="barTab" />,
    skins: <SkinDealerTag key="skins" />,
    sniper: <SniperTag key="sniper" />,
    snake: <SnakebitTag key="snake" />,
    hustler: <HustlerTag key="hustler" />,
  };
  return <>{tags.map((t) => one[t])}</>;
}

function Mark({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function MugMark() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 4h7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4ZM10 6h2a1.5 1.5 0 0 1 1.5 1.5v1A1.5 1.5 0 0 1 12 10h-2M3 4c0-1.5 1-2 2-2 .5-1 2.5-1 3 0 1 0 2 .5 2 2" />
    </svg>
  );
}

function FlamingoMark() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8 15V7L3 11c1-4 3-6 5-6 1.5 0 2.5-1 2.5-2.2C10.5 1.8 9.7 1 8.8 1 8 1 7.5 1.6 7.5 2.3" />
    </svg>
  );
}

function CupMark() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 2h8v4a4 4 0 0 1-8 0V2ZM8 10v3M5 14h6M4 4H2v1a2 2 0 0 0 2 2M12 4h2v1a2 2 0 0 1-2 2" />
    </svg>
  );
}

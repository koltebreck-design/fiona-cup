import type { ReactNode } from "react";

// Tags and chips: 6px corners. "fiona" is pink and only for the Fiona spot.
type Tone = "fiona" | "accent" | "neutral" | "amber" | "amberLine" | "go";

const tones: Record<Tone, string> = {
  fiona: "bg-neon text-on-neon",
  accent: "border border-accent text-accent-ink",
  neutral: "border border-line-strong text-ink-muted",
  amber: "bg-amber text-on-amber",
  amberLine: "border border-amber text-amber-ink",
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
    <Tag tone="amberLine">
      <MugMark />
      Bar tab
    </Tag>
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

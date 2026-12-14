"use client";

// + and - control. "big" is for the score (72px buttons), "small" for putts (56px).
export function Stepper({
  value,
  onChange,
  min = 1,
  max = 15,
  size = "big",
  label,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  size?: "big" | "small";
  label: string;
}) {
  const btn =
    size === "big"
      ? "h-tap-big w-tap-big"
      : "h-tap w-tap";
  const btnClass = `${btn} inline-flex items-center justify-center rounded-control border border-line-strong bg-surface-sunken text-ink disabled:opacity-50`;
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button
        type="button"
        className={btnClass}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={`${label}: one less`}
      >
        <Glyph kind="minus" />
      </button>
      <output
        className={`${size === "big" ? "score-xl w-tap-big" : "score w-12"} text-center`}
        aria-live="polite"
      >
        {value}
      </output>
      <button
        type="button"
        className={btnClass}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`${label}: one more`}
      >
        <Glyph kind="plus" />
      </button>
    </div>
  );
}

function Glyph({ kind }: { kind: "plus" | "minus" }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <path d={kind === "plus" ? "M12 5v14M5 12h14" : "M5 12h14"} />
    </svg>
  );
}

import { useId } from "react";

// The Fiona flamingo: a thin neon line drawing that sits right on the app background,
// with no circle or square behind it. Same drawing as public/fiona-logo.svg (from the
// design system); its pink is the logo's own, not a design token.
// With `draw`, the line draws itself in (the splash screen).
// Only the big logo (Home, the splash intro) glows. Smaller ones (the header, Results, the
// empty Hall, the splash finale) are a crisp thin line with no glow: the blur is drawn in the
// logo's own units, so at small sizes it would be as wide as the line and wash it out.
const GLOW_FROM = 120;
const RING = "M72 124.2 A49.3 49.3 0 1 1 86.7 123";
const BIRD = "M72 124.2 L72 60 C61 68 52 82 49.7 94.7 L72 85.3 C80 82 87 79 90 75 C93 70 92 65 89.5 60 C87 55 85.5 50 87.5 46.5 C90 42 97 41 100.5 44.5 C103.5 47.5 103.5 55 102.5 62.5 L96.7 55.3";

export function LogoMark({
  size,
  decorative = false,
  draw = false,
  className = "",
}: {
  size: number;
  decorative?: boolean;
  draw?: boolean;
  className?: string;
}) {
  const glow = useId();
  const crisp = size < GLOW_FROM;
  const line = draw ? { pathLength: 1, className: "logo-draw" } : {};
  return (
    <svg
      width={size}
      height={size}
      viewBox="0.6 0 150 150"
      className={`shrink-0 overflow-visible ${className}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "Fiona Golf flamingo logo"}
      aria-hidden={decorative || undefined}
    >
      {!crisp && (
        <defs>
          <filter id={glow} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.1" result="b1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b2" />
            <feMerge>
              <feMergeNode in="b2" />
              <feMergeNode in="b1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      )}
      <g
        fill="none"
        stroke="#F46BAA"
        // About 1.6px on screen for the big glowing logo, a thinner 1.25px when crisp.
        strokeWidth={crisp ? (1.25 * 150) / size : Math.max(0.9, (1.6 * 150) / size)}
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={crisp ? undefined : `url(#${glow})`}
      >
        <path {...line} d={RING} />
        <path {...line} d={BIRD} />
      </g>
    </svg>
  );
}

/** The Hall of Shame trophy: the logo standing on a small plinth. Always crisp (no glow). */
export function FionaTrophy({ width }: { width: number }) {
  return (
    <svg width={width} height={width * 1.25} viewBox="26 24 106 132" className="shrink-0" aria-hidden="true">
      <g fill="none" stroke="#F46BAA" strokeWidth={(1.5 * 106) / width} strokeLinecap="round" strokeLinejoin="round">
        <path d={RING} />
        <path d={BIRD} />
        <path d="M54 140h50v10H54z" />
        <path d="M48 150h62" />
      </g>
    </svg>
  );
}

import { useId } from "react";
import { initials } from "@/lib/profile-rules";
import type { ProfileColor } from "@/lib/profile-rules";

// A profile picture: a circle (one of the few full circles in the app) with a ring in the
// player's own color (solid, gradient or metallic). No photo yet: their initials in ink on the raised surface.
// Drawn as an SVG sized by a number, like the logo, so any size stays token-free.

/** Each ring color as gradient stops (token names): a solid color is one stop, a gradient
 * two, and a metallic sheen alternates light and dark bands. */
export const COLOR_PAINT: Record<ProfileColor, string[]> = {
  teal: ["--accent"],
  green: ["--go"],
  mint: ["--skins"],
  sky: ["--pin"],
  violet: ["--bar-tab"],
  orange: ["--snake"],
  gold: ["--amber"],
  silver: ["--hustler"],
  pink: ["--neon"],
  chartreuse: ["--chartreuse"],
  red: ["--red"],
  chrome: ["--chrome-hi", "--chrome-lo", "--chrome-hi", "--chrome-lo"],
  "gold-leaf": ["--gold-leaf-hi", "--gold-leaf-lo", "--gold-leaf-hi", "--gold-leaf-lo"],
  bronze: ["--bronze-hi", "--bronze-lo", "--bronze-hi", "--bronze-lo"],
  aqua: ["--skins", "--pin"],
  sunset: ["--snake", "--neon"],
  aurora: ["--bar-tab", "--skins"],
};

/** The paint for one ring color, for an SVG's <defs>: fill or stroke with url(#id). */
export function RingPaint({ id, color }: { id: string; color: ProfileColor }) {
  const stops = COLOR_PAINT[color];
  const all = stops.length === 1 ? [stops[0], stops[0]] : stops;
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      {all.map((v, i) => (
        <stop key={i} offset={i / (all.length - 1)} style={{ stopColor: `var(${v})` }} />
      ))}
    </linearGradient>
  );
}

export function Avatar({
  name,
  photoUrl,
  color,
  size,
  decorative = false,
}: {
  name: string;
  photoUrl: string | null;
  color: ProfileColor;
  size: number;
  decorative?: boolean;
}) {
  const clip = useId();
  const paint = useId();
  const ring = size >= 72 ? 3 : 2; // in the 48-unit drawing
  const inner = 24 - ring - 1;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className="shrink-0"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${name}'s profile picture`}
      aria-hidden={decorative || undefined}
    >
      <defs>
        <RingPaint id={paint} color={color} />
        <clipPath id={clip}>
          <circle cx="24" cy="24" r={inner} />
        </clipPath>
      </defs>
      <circle cx="24" cy="24" r={24 - ring / 2} fill="none" stroke={`url(#${paint})`} strokeWidth={ring} />
      <circle cx="24" cy="24" r={inner} className="fill-surface-raised" />
      {photoUrl ? (
        <image
          href={photoUrl}
          x={24 - inner}
          y={24 - inner}
          width={inner * 2}
          height={inner * 2}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clip})`}
        />
      ) : (
        <text
          x="24"
          y="24"
          dy="0.35em"
          textAnchor="middle"
          className="fill-ink font-display"
          fontSize="16"
          fontWeight="800"
        >
          {initials(name)}
        </text>
      )}
    </svg>
  );
}

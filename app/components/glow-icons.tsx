import type { CSSProperties } from "react";

// Glowing neon line icons for the splash screen and the wrap-up: thin tubes like the
// flamingo logo, each in its leaderboard tag's color, with a soft halo behind. With
// `draw`, the line draws itself in (timed by the --d delay set on a parent).

export type GlowIconName =
  | "cup"
  | "fiona"
  | "beer"
  | "skins"
  | "pin"
  | "snake"
  | "nassau"
  | "birdie"
  | "last"
  | "fire";

const ICONS: Record<GlowIconName, { color: string; d: string[]; scale?: number; center?: [number, number] }> = {
  cup: {
    color: "text-amber",
    d: [
      "M21 12h22v11c0 7.5-4.9 13-11 13s-11-5.5-11-13V12Z",
      "M21 16h-6c0 7 3.2 10.5 7.5 11",
      "M43 16h6c0 7-3.2 10.5-7.5 11",
      "M32 36v9",
      "M25 45h14v7H25z",
      "M21 52h22",
    ],
  },
  fiona: {
    color: "text-neon",
    // The flamingo from the logo (same path), without its circle, scaled into the box.
    d: ["M72 124.2 L72 60 C61 68 52 82 49.7 94.7 L72 85.3 C80 82 87 79 90 75 C93 70 92 65 89.5 60 C87 55 85.5 50 87.5 46.5 C90 42 97 41 100.5 44.5 C103.5 47.5 103.5 55 102.5 62.5 L96.7 55.3"],
    scale: 0.64,
    center: [76.6, 82.6],
  },
  beer: {
    color: "text-bar-tab",
    d: [
      "M15 22h24v28a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V22Z",
      "M39 28h5a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5h-5",
      "M15 22c-1-5 3-8 7-7 2-4 9-4 11 0 4-1 7.5 2 6 7",
      "M23 30v16M31 30v16",
    ],
  },
  skins: { color: "text-skins", d: ["M32 8 52 30 32 56 12 30Z", "M12 30h40", "M24 30l8 26 8-26-8-22-8 22Z"] },
  pin: {
    color: "text-pin",
    d: ["M32 6v12M32 46v12M6 32h12M46 32h12", "M32 18a14 14 0 1 0 0 28 14 14 0 0 0 0-28Z", "M32 29.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"],
  },
  snake: {
    color: "text-snake",
    d: ["M47 15c-6-5-25-4.5-25 5.5S47 27 47 37s-19 15-32 8", "M47 15l5-3M47 15l6 1"],
  },
  nassau: { color: "text-hustler", d: ["M8 46 24 30l10 10 20-20", "M42 20h12v12"] },
  birdie: {
    color: "text-accent-ink",
    d: ["M32 8l6.5 15 16 1.5-12 10.5 3.6 16L32 42.6 17.9 51l3.6-16-12-10.5 16-1.5L32 8Z"],
  },
  last: { color: "text-ink-muted", d: ["M8 18 24 34l10-10 20 20", "M42 44h12V32"] },
  fire: {
    color: "text-amber",
    d: ["M32 57c-10 0-16-7-16-15.5 0-9.5 8-13 8-22.5 6 4 10 10 9 16.5 3-2 5-5.5 5-9.5 6 5 10 11.5 10 17.5C48 50.5 42 57 32 57Z"],
  },
};

export function GlowIcon({
  name,
  size = 96,
  draw = false,
  className = "",
}: {
  name: GlowIconName;
  size?: number;
  draw?: boolean;
  className?: string;
}) {
  const icon = ICONS[name];
  // Thin line at any size: about 2px on screen, like the logo.
  const scale = icon.scale ?? 1;
  const width = Math.max(1.2, (2 * 64) / size) / scale;
  const move = icon.center ? `translate(32 32) scale(${scale}) translate(${-icon.center[0]} ${-icon.center[1]})` : undefined;
  return (
    <span className={`relative inline-flex items-center justify-center ${icon.color} ${className}`} aria-hidden>
      <span className="glow-halo absolute inset-0" />
      <svg width={size} height={size} viewBox="0 0 64 64" className="glow-line relative overflow-visible" fill="none">
        <g transform={move}>
        {icon.d.map((d) => (
          <path
            key={d}
            d={d}
            stroke="currentColor"
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
            {...(draw ? { pathLength: 1, className: "glow-draw" } : {})}
          />
        ))}
        </g>
      </svg>
    </span>
  );
}

/** Sets the --d delay that a headline's morph and its icon's draw-in both wait for. */
export function delay(ms: number): CSSProperties {
  return { ["--d" as string]: `${ms}ms` } as CSSProperties;
}

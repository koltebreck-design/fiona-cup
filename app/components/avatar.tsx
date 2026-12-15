import { useId } from "react";
import { initials } from "@/lib/profile-rules";
import type { ProfileColor } from "@/lib/profile-rules";

// A profile picture: a circle (one of the few full circles in the app) with a ring in the
// player's own color. No photo yet: their initials in ink on the raised surface.
// Drawn as an SVG sized by a number, like the logo, so any size stays token-free.

export const COLOR_RING: Record<ProfileColor, string> = {
  teal: "text-accent",
  green: "text-go",
  mint: "text-skins",
  sky: "text-pin",
  violet: "text-bar-tab",
  orange: "text-snake",
  gold: "text-amber",
  silver: "text-hustler",
};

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
  const ring = size >= 72 ? 3 : 2; // in the 48-unit drawing
  const inner = 24 - ring - 1;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`shrink-0 ${COLOR_RING[color]}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${name}'s profile picture`}
      aria-hidden={decorative || undefined}
    >
      <circle cx="24" cy="24" r={24 - ring / 2} fill="none" stroke="currentColor" strokeWidth={ring} />
      <defs>
        <clipPath id={clip}>
          <circle cx="24" cy="24" r={inner} />
        </clipPath>
      </defs>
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

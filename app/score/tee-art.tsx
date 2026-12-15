// The golf tee in "Spin the tee": a thin white wooden tee, point up, with shading so it
// looks round and fine wood grain running along it. Token colors only: `hustler` (silver
// white) for the paint, `line-strong` for the shading, outline and grain.

// The slim tee: a thin shank, a small cup and visible grain.
const LOOK = { grain: 0.7, streaks: true, thin: true, cup: 5.6 };

function shape(thin: boolean, cup: number) {
  const s = thin ? 0.9 : 1.5; // half the shank width at the cup end
  const r = 10 + s;
  const l = 10 - s;
  const R = 10 + cup; // the cup's outer edge
  const L = 10 - cup;
  return `M10 2 C10.5 2 10.8 4 10.85 8 L${r} 52 Q${r + 0.2} 58 ${R - 1.6} 62 Q${R} 63.6 ${R} 66 L${R} 67 Q${R} 68.5 ${R - 1.6} 68.5 L${L + 1.6} 68.5 Q${L} 68.5 ${L} 67 L${L} 66 Q${L} 63.6 ${L + 1.6} 62 Q${l - 0.2} 58 ${l} 52 L9.15 8 C9.2 4 9.5 2 10 2 Z`;
}

export function TeeArt({ id, className = "" }: { id: string; className?: string }) {
  const o = LOOK;
  const d = shape(o.thin, o.cup);
  return (
    <svg viewBox="0 0 20 72" aria-hidden className={className}>
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={d} />
        </clipPath>
        {/* Round shading: darker at both edges, a bright stripe left of center. */}
        <linearGradient id={`${id}-shade`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--line-strong)", stopOpacity: 0.55 }} />
          <stop offset="0.32" style={{ stopColor: "var(--line-strong)", stopOpacity: 0 }} />
          <stop offset="0.55" style={{ stopColor: "var(--line-strong)", stopOpacity: 0.08 }} />
          <stop offset="1" style={{ stopColor: "var(--line-strong)", stopOpacity: 0.7 }} />
        </linearGradient>
        {/* Wood grain: noise stretched along the tee, so it reads as long fibres. */}
        <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55 0.018" numOctaves="4" seed="11" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.6 -1.1" result="a" />
          <feFlood style={{ floodColor: "var(--line-strong)" }} />
          <feComposite in2="a" operator="in" />
        </filter>
      </defs>
      <path d={d} style={{ fill: "var(--hustler)" }} />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x="0" y="0" width="20" height="72" filter={`url(#${id}-grain)`} opacity={o.grain} />
        {o.streaks && (
          <g fill="none" style={{ stroke: "var(--line-strong)" }} strokeWidth="0.25" strokeLinecap="round" opacity="0.6">
            <path d="M9.6 10 C9.5 24 9.7 38 9.4 50 Q8 58 5 64" />
            <path d="M10.5 16 C10.6 28 10.4 40 10.7 51 Q12 59 14.5 64.5" />
          </g>
        )}
        <rect x="0" y="0" width="20" height="72" fill={`url(#${id}-shade)`} />
        {/* The cup's rim, seen from the side. */}
        <ellipse cx="10" cy="68.3" rx={o.cup - 0.2} ry="1.1" style={{ fill: "var(--line-strong)" }} opacity="0.35" />
      </g>
      <path d={d} fill="none" style={{ stroke: "var(--line-strong)" }} strokeWidth="0.35" strokeLinejoin="round" />
    </svg>
  );
}

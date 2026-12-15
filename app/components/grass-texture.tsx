// The texture behind every screen (drawn once in app/layout.tsx), the same over the whole
// screen and drawn by the browser (no picture to download). It sits behind everything, so
// cards and rows stay solid on top. Only one of the two shows (app/globals.css):
// - dark mode: a tight green, a very fine even speckle in the `go` green at 30% (`.home-grass`),
//   like a freshly cut putting green;
// - light mode: paper grain, a fine gray speckle in the ink color (`.home-paper`).
export function GrassTexture() {
  return (
    <>
      <svg aria-hidden className="home-grass pointer-events-none fixed inset-0 -z-10 h-full w-full text-go">
        <filter id="grass" x="0" y="0" width="100%" height="100%">
          {/* Very fine, even noise in every direction: short-cut grass seen from above. */}
          <feTurbulence type="fractalNoise" baseFrequency="2.4" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.2 -0.95" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
        <rect width="100%" height="100%" fill="currentColor" filter="url(#grass)" />
      </svg>
      <svg aria-hidden className="home-paper pointer-events-none fixed inset-0 -z-10 h-full w-full text-ink">
        <filter id="paper" x="0" y="0" width="100%" height="100%">
          {/* Even, fine noise in every direction, like card stock. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.6 -0.55" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
        <rect width="100%" height="100%" fill="currentColor" filter="url(#paper)" />
      </svg>
    </>
  );
}

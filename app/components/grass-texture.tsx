// The texture behind every screen (drawn once in app/layout.tsx), the same over the whole
// screen and drawn by the browser (no picture to download). It sits behind everything, so
// cards and rows stay solid on top. Only one of the two shows (app/globals.css):
// - dark mode: grass, a fine vertical grain in the `go` green at 14% (`.home-grass`);
// - light mode: paper grain, a fine gray speckle in the ink color (`.home-paper`).
export function GrassTexture() {
  return (
    <>
      <svg aria-hidden className="home-grass pointer-events-none fixed inset-0 -z-10 h-full w-full text-go">
        <filter id="grass" x="0" y="0" width="100%" height="100%">
          {/* Stretched noise: tight across, long up and down, so it reads as blades. */}
          <feTurbulence type="fractalNoise" baseFrequency="1.1 0.06" numOctaves="3" seed="7" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 -0.45" />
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

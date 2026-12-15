// A faint grass texture behind every screen (drawn once in app/layout.tsx), the same over the
// whole screen. Fine vertical grain, drawn by the browser (no picture to download), in the `go`
// green at 14% (`.home-grass` in app/globals.css). It sits behind everything, so cards and rows stay solid on top.
export function GrassTexture() {
  return (
    <svg aria-hidden className="home-grass pointer-events-none fixed inset-0 -z-10 h-full w-full text-go">
      <filter id="grass" x="0" y="0" width="100%" height="100%">
        {/* Stretched noise: tight across, long up and down, so it reads as blades. */}
        <feTurbulence type="fractalNoise" baseFrequency="1.1 0.06" numOctaves="3" seed="7" />
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 -0.45" />
        <feComposite in="SourceGraphic" operator="in" />
      </filter>
      <rect width="100%" height="100%" fill="currentColor" filter="url(#grass)" />
    </svg>
  );
}

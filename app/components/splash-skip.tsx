"use client";

// Ends the splash screen right away (same as it finishing by itself).
export function SplashSkip() {
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.splash = "seen";
      }}
      className="absolute top-0 right-0 m-2 flex min-h-tap items-center rounded-control px-4 wordmark-sm text-ink-muted"
    >
      Skip
    </button>
  );
}

import { LogoMark } from "./logo-badge";

// The launch screen: the flamingo draws itself in, FIONA rises under it, then the whole
// screen fades away to the app. Shown once each time the app is opened (the script in
// app/layout.tsx marks it seen for the rest of the visit). Pure CSS, so it shows from
// the very first paint, before any JavaScript runs. Phones set to reduce motion get a
// short, still version.
export function Splash() {
  return (
    <div aria-hidden className="splash fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-surface">
      <LogoMark size={176} decorative draw />
      <div className="flex flex-col items-center gap-1">
        <span className="splash-rise wordmark-xl text-ink">Fiona</span>
        <span className="splash-rise splash-late wordmark text-ink-muted">Golf</span>
      </div>
    </div>
  );
}

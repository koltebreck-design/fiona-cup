import { LogoBadge } from "./components/logo-badge";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12 text-center">
      <LogoBadge size={224} priority />
      <div className="flex flex-col gap-3">
        <h1 className="display-xl">
          Fiona Cup
          <br />
          2026
        </h1>
        <p className="body text-ink-muted">Sunday, December 27 · 8 players</p>
      </div>
    </main>
  );
}

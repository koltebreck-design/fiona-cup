import { formatShortDay } from "./history";

type RoundNameFields = { kind: "cup" | "regular"; year: number; course_name: string; play_date: string };

// How a round is named on screen. A Cup has a name of its own ("Fiona Cup 2026"); a regular
// round goes by where and when it was played, because the FIONA GOLF brand is already in the
// header and repeating it on every screen says nothing.

/** The round's name: "Fiona Cup 2026", or the course for a regular round. */
export function roundName(e: RoundNameFields): string {
  return e.kind === "cup" ? `Fiona Cup ${e.year}` : e.course_name;
}

/** The line under a page title: "Fiona Cup 2026 · Course" or "Course · Dec 15". */
export function roundLine(e: RoundNameFields): string {
  return e.kind === "cup" ? `Fiona Cup ${e.year} · ${e.course_name}` : `${e.course_name} · ${formatShortDay(e.play_date)}`;
}

/** In a sentence: "Fiona Cup 2026 at Course" or "the round at Course". */
export function roundAt(e: RoundNameFields): string {
  return e.kind === "cup" ? `Fiona Cup ${e.year} at ${e.course_name}` : `the round at ${e.course_name}`;
}

/** The same, starting a sentence: "The round at Course". */
export function RoundAt(e: RoundNameFields): string {
  const s = roundAt(e);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

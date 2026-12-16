// Which holes a round plays and in what order: all 18, the front 9 (1-9) or the back 9 (10-18),
// starting on any of them (hole 1 by default) and wrapping around, e.g. 10-18 then 1-9.
// The course keeps all 18 holes; a round works only with the ones it plays.
// Pure functions, tested in tests/round-holes.test.ts.

export type HolesPlayed = "all" | "front" | "back";

export const HOLES_CHOICES: Array<{ value: HolesPlayed; label: string }> = [
  { value: "all", label: "18 holes" },
  { value: "front", label: "Front 9" },
  { value: "back", label: "Back 9" },
];

export function isHolesPlayed(v: unknown): v is HolesPlayed {
  return v === "all" || v === "front" || v === "back";
}

/** The hole numbers a round plays, in card order. */
export function playedNumbers(holesPlayed: HolesPlayed): number[] {
  const from = holesPlayed === "back" ? 10 : 1;
  const count = holesPlayed === "all" ? 18 : 9;
  return Array.from({ length: count }, (_, i) => from + i);
}

/** 18 or 9. */
export function holeCount(holesPlayed: HolesPlayed): number {
  return holesPlayed === "all" ? 18 : 9;
}

/** The starting hole, kept inside the holes played (the first of them when it isn't). */
export function cleanStart(holesPlayed: HolesPlayed, start: number): number {
  const played = playedNumbers(holesPlayed);
  return played.includes(start) ? start : played[0];
}

/** The order the holes are played in: from the starting hole to the last, then round from the first. */
export function playOrder(holesPlayed: HolesPlayed, start: number): number[] {
  const played = playedNumbers(holesPlayed);
  const at = played.indexOf(cleanStart(holesPlayed, start));
  return [...played.slice(at), ...played.slice(0, at)];
}

/**
 * The round's holes in play order. Each gets `alloc_index`: its stroke index among the holes
 * played (1 = hardest), which decides where handicap strokes fall. On 18 holes it is the
 * card's own stroke index; on 9 it ranks the nine (the card's 1, 3, 5 ... become 1, 2, 3 ...).
 */
export function roundHoles<H extends { number: number; stroke_index: number }>(
  holes: H[],
  holesPlayed: HolesPlayed,
  start: number,
): Array<H & { alloc_index: number }> {
  const byNumber = new Map(holes.map((h) => [h.number, h]));
  const ordered = playOrder(holesPlayed, start)
    .map((n) => byNumber.get(n))
    .filter((h): h is H => h !== undefined);
  const rank = new Map(
    [...ordered].sort((a, b) => a.stroke_index - b.stroke_index || a.number - b.number).map((h, i) => [h.number, i + 1]),
  );
  return ordered.map((h) => ({ ...h, alloc_index: holesPlayed === "all" ? h.stroke_index : rank.get(h.number)! }));
}

/** Par of the holes played. */
export function playedPar(holes: Array<{ number: number; par: number }>, holesPlayed: HolesPlayed): number {
  const played = new Set(playedNumbers(holesPlayed));
  return holes.filter((h) => played.has(h.number)).reduce((sum, h) => sum + h.par, 0);
}

/** "18 holes", "Back 9", "Front 9 · from hole 4": for headers and lists. */
export function holesLabel(holesPlayed: HolesPlayed, start: number): string {
  const name = HOLES_CHOICES.find((c) => c.value === holesPlayed)!.label;
  const first = cleanStart(holesPlayed, start);
  return first === playedNumbers(holesPlayed)[0] ? name : `${name} · from hole ${first}`;
}

/** The play order in runs, e.g. "13–18, then 10–12" (one run when starting on the first hole). */
export function orderRuns(holesPlayed: HolesPlayed, start: number): string {
  const order = playOrder(holesPlayed, start);
  const runs: Array<[number, number]> = [];
  for (const n of order) {
    const last = runs.at(-1);
    if (last && last[1] + 1 === n) last[1] = n;
    else runs.push([n, n]);
  }
  return runs.map(([a, b]) => `${a}–${b}`).join(", then ");
}

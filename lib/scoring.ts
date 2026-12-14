// Golf math for the Fiona Cup, following docs/PLAN.md.
// Stage 1 uses it to keep the sample data consistent; Stage 3 adds tests.

export type Hole = { number: number; par: number; strokeIndex: number };

/** Course handicap = Index x (Slope / 113) + (Course Rating - Par), rounded. */
export function courseHandicap(
  index: number,
  slope: number,
  rating: number,
  par: number,
): number {
  return Math.round(index * (slope / 113) + (rating - par));
}

/** Manual course handicap for players with no index: 90% of their average over par, capped at 36. */
export function manualCourseHandicap(averageOverPar: number): number {
  return Math.min(36, Math.round(averageOverPar * 0.9));
}

/** Strokes received on a hole: one per 18, plus one more on the hardest holes (stroke index 1 = hardest). */
export function strokesOnHole(courseHcp: number, strokeIndex: number): number {
  if (courseHcp <= 0) return 0;
  const base = Math.floor(courseHcp / 18);
  return base + (strokeIndex <= courseHcp % 18 ? 1 : 0);
}

/** No hole counts worse than net double bogey (par + 2 + strokes received). */
export function adjustedGross(gross: number, par: number, strokes: number): number {
  return Math.min(gross, par + 2 + strokes);
}

/** Net score on one hole, after the net double bogey cap. */
export function netOnHole(gross: number, hole: Hole, courseHcp: number): number {
  const strokes = strokesOnHole(courseHcp, hole.strokeIndex);
  return adjustedGross(gross, hole.par, strokes) - strokes;
}

/** "E", "+3", "−2" (with a true minus sign). */
export function formatToPar(n: number): string {
  if (n === 0) return "E";
  return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}

export type ScoreName =
  | "Albatross"
  | "Eagle"
  | "Birdie"
  | "Par"
  | "Bogey"
  | "Double"
  | "Triple+";

export function scoreName(gross: number, par: number): ScoreName {
  const diff = gross - par;
  if (diff <= -3) return "Albatross";
  if (diff === -2) return "Eagle";
  if (diff === -1) return "Birdie";
  if (diff === 0) return "Par";
  if (diff === 1) return "Bogey";
  if (diff === 2) return "Double";
  return "Triple+";
}

/**
 * Countback for tied net totals: back 9, then last 6, last 3, then the 18th, all net.
 * Returns negative when a is better (lower).
 */
export function countback(aNet: number[], bNet: number[]): number {
  const sum = (xs: number[], from: number) => xs.slice(from).reduce((s, x) => s + x, 0);
  for (const from of [9, 12, 15, 17]) {
    const diff = sum(aNet, from) - sum(bNet, from);
    if (diff !== 0) return diff;
  }
  return 0;
}

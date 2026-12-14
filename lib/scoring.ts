// Golf math for the Fiona Cup, following docs/PLAN.md.
// Tested in tests/scoring.test.ts.

export type Hole = { number: number; par: number; strokeIndex: number };

/** Rounds to the nearest whole number, .5 up, ignoring tiny computer rounding errors (1.4999999999999973 → 2 when it means 1.5). */
function roundHalfUp(x: number): number {
  return Math.round(Math.round(x * 1e6) / 1e6);
}

/** Course handicap = Index x (Slope / 113) + (Course Rating - Par), rounded. */
export function courseHandicap(
  index: number,
  slope: number,
  rating: number,
  par: number,
): number {
  return roundHalfUp(index * (slope / 113) + (rating - par));
}

/** Manual course handicap for players with no index: 90% of their average over par, never below 0, capped at 36. */
export function manualCourseHandicap(averageOverPar: number): number {
  return Math.min(36, Math.max(0, roundHalfUp(averageOverPar * 0.9)));
}

/**
 * Strokes received on a hole, by stroke index (1 = hardest).
 * Every player gets one stroke per full 18, then one more on the hardest holes
 * (a course handicap of 20 = 2 strokes on SI 1 and 2, 1 stroke everywhere else).
 * A plus handicap (below 0) gives strokes back on the easiest holes instead: -2 = -1 on SI 18 and 17.
 */
export function strokesOnHole(courseHcp: number, strokeIndex: number): number {
  if (courseHcp < 0) {
    return strokeIndex > 18 + courseHcp ? -1 : 0;
  }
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

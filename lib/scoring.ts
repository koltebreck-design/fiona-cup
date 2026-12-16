// Golf math for Fiona Golf, following docs/PLAN.md.
// Tested in tests/scoring.test.ts.

/** `strokeIndex` decides where handicap strokes fall, over `of` holes (18, or 9 in a 9-hole round,
 * where it is the hole's rank among the nine). */
export type Hole = { number: number; par: number; strokeIndex: number; of?: number };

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

/**
 * Course handicap for 9 holes (the World Handicap System's 9-hole version, using half the
 * 18-hole rating): Index / 2 x (Slope / 113) + (Course Rating / 2 - par of the nine), rounded.
 */
export function nineHoleCourseHandicap(index: number, slope: number, rating: number, ninePar: number): number {
  return roundHalfUp((index / 2) * (slope / 113) + (rating / 2 - ninePar));
}

/** A manual (18-hole) course handicap for 9 holes: half of it, rounded. */
export function halfHandicap(courseHcp: number): number {
  return roundHalfUp(courseHcp / 2);
}

/** Manual course handicap for players with no index: 90% of their average over par, never below 0, capped at 36. */
export function manualCourseHandicap(averageOverPar: number): number {
  return Math.min(36, Math.max(0, roundHalfUp(averageOverPar * 0.9)));
}

/**
 * Strokes received on a hole, by stroke index (1 = hardest) over `of` holes (18, or 9).
 * Every player gets one stroke per full round of holes, then one more on the hardest holes
 * (on 18, a course handicap of 20 = 2 strokes on SI 1 and 2, 1 stroke everywhere else).
 * A plus handicap (below 0) gives strokes back on the easiest holes instead: -2 = -1 on SI 18 and 17.
 */
export function strokesOnHole(courseHcp: number, strokeIndex: number, of = 18): number {
  if (courseHcp < 0) {
    return strokeIndex > of + courseHcp ? -1 : 0;
  }
  const base = Math.floor(courseHcp / of);
  return base + (strokeIndex <= courseHcp % of ? 1 : 0);
}

/** No hole counts worse than net double bogey (par + 2 + strokes received). */
export function adjustedGross(gross: number, par: number, strokes: number): number {
  return Math.min(gross, par + 2 + strokes);
}

/** Net score on one hole, after the net double bogey cap. */
export function netOnHole(gross: number, hole: Hole, courseHcp: number): number {
  const strokes = strokesOnHole(courseHcp, hole.strokeIndex, hole.of);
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
 * Countback for tied net totals, over the holes played in card order: on 18 the back 9, then
 * the last 6, last 3 and the 18th; on 9 the last 6, last 3 and the last hole. All net.
 * Returns negative when a is better (lower).
 */
export function countback(aNet: number[], bNet: number[]): number {
  const sum = (xs: number[], from: number) => xs.slice(from).reduce((s, x) => s + x, 0);
  const n = aNet.length;
  const cuts = n >= 18 ? [n - 9, n - 6, n - 3, n - 1] : [n - 6, n - 3, n - 1];
  for (const from of cuts.filter((c) => c > 0)) {
    const diff = sum(aNet, from) - sum(bNet, from);
    if (diff !== 0) return diff;
  }
  return 0;
}

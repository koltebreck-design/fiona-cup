// Rules for the Setup and Players forms. Pure functions, so they are easy to test
// (tests/setup-rules.test.ts) and the server runs the exact same checks.

import { courseHandicap, manualCourseHandicap } from "./scoring";

export type FieldErrors = Record<string, string>;
export type Result<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

export type HoleInput = { number: number; par: number; strokeIndex: number };

export type EventInput = {
  year: number;
  playDate: string; // YYYY-MM-DD
  firstTee: string | null; // HH:MM
  joinCode: string;
  courseName: string;
  tees: string;
  courseRating: number;
  slope: number;
  holes: HoleInput[];
  skinsOn: boolean;
  closestToPinOn: boolean;
  snakeOn: boolean;
  nassauOn: boolean;
  beerPuttOn: boolean;
};

export type Course = { slope: number; courseRating: number; par: number };

/** Par for the course is always the sum of the 18 hole pars. */
export function coursePar(holes: HoleInput[]): number {
  return holes.reduce((sum, h) => sum + h.par, 0);
}

function text(form: FormData, key: string): string {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function num(raw: string): number {
  return raw === "" ? NaN : Number(raw.replace(",", "."));
}

const SIDE_GAME_FIELDS = ["skinsOn", "closestToPinOn", "snakeOn", "nassauOn", "beerPuttOn"] as const;

/** Reads and checks the Setup form. Hole fields are named par-1..par-18 and si-1..si-18. */
export function parseEventForm(form: FormData): Result<EventInput> {
  const errors: FieldErrors = {};

  const year = num(text(form, "year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) errors.year = "Enter a year like 2026.";

  const playDate = text(form, "playDate");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(playDate) || Number.isNaN(Date.parse(playDate))) {
    errors.playDate = "Pick the date of the round.";
  } else if (Number.isInteger(year) && Number(playDate.slice(0, 4)) !== year) {
    errors.playDate = `The date should be in ${year}.`;
  }

  const firstTeeRaw = text(form, "firstTee");
  const firstTee = firstTeeRaw === "" ? null : firstTeeRaw;
  if (firstTee !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(firstTee)) errors.firstTee = "Use a time like 09:10.";

  const joinCode = text(form, "joinCode");
  if (!/^\d{4}$/.test(joinCode)) errors.joinCode = "The round code is exactly 4 digits.";

  const courseName = text(form, "courseName");
  if (courseName.length < 1 || courseName.length > 80) errors.courseName = "Enter the course name.";

  const tees = text(form, "tees");
  if (tees.length < 1 || tees.length > 30) errors.tees = "Enter the tees you play, like White.";

  const courseRating = num(text(form, "courseRating"));
  if (!(courseRating >= 50 && courseRating <= 90)) errors.courseRating = "Course rating is usually 60 to 80, like 70.4.";
  else if (Math.round(courseRating * 10) !== courseRating * 10) errors.courseRating = "Use one decimal place, like 70.4.";

  const slope = num(text(form, "slope"));
  if (!Number.isInteger(slope) || slope < 55 || slope > 155) errors.slope = "Slope is a whole number from 55 to 155.";

  const holes: HoleInput[] = [];
  for (let n = 1; n <= 18; n++) {
    const par = num(text(form, `par-${n}`));
    const strokeIndex = num(text(form, `si-${n}`));
    if (!Number.isInteger(par) || par < 3 || par > 6) errors[`par-${n}`] = `Hole ${n}: par is 3 to 6.`;
    if (!Number.isInteger(strokeIndex) || strokeIndex < 1 || strokeIndex > 18) {
      errors[`si-${n}`] = `Hole ${n}: stroke index is 1 to 18.`;
    }
    holes.push({ number: n, par, strokeIndex });
  }
  const holeErrors = checkStrokeIndexes(holes);
  if (holeErrors) errors.holes = holeErrors;

  const sideGames = Object.fromEntries(SIDE_GAME_FIELDS.map((f) => [f, form.get(f) === "on"])) as Record<
    (typeof SIDE_GAME_FIELDS)[number],
    boolean
  >;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { year, playDate, firstTee, joinCode, courseName, tees, courseRating, slope, holes, ...sideGames },
  };
}

/** Each stroke index 1 to 18 must be used exactly once. Returns a message, or null when fine. */
export function checkStrokeIndexes(holes: HoleInput[]): string | null {
  const seen = new Map<number, number[]>();
  for (const h of holes) {
    if (!Number.isInteger(h.strokeIndex)) continue;
    seen.set(h.strokeIndex, [...(seen.get(h.strokeIndex) ?? []), h.number]);
  }
  const dupes = [...seen].filter(([, holeNumbers]) => holeNumbers.length > 1);
  if (dupes.length > 0) {
    const [si, holeNumbers] = dupes[0];
    return `Stroke index ${si} is used on holes ${holeNumbers.join(" and ")}. Each number 1 to 18 is used once.`;
  }
  const missing = Array.from({ length: 18 }, (_, i) => i + 1).filter((si) => !seen.has(si));
  if (missing.length > 0 && missing.length < 18) return `Stroke index ${missing.join(", ")} is missing.`;
  return null;
}

export type PlayerInput = {
  name: string;
  foursome: 1 | 2;
  handicapIndex: number | null;
  /** Only for players without an index: their usual 18-hole score. */
  averageScore: number | null;
  nassauTeam: "A" | "B" | null;
};

/** Reads and checks the add/edit player form. */
export function parsePlayerForm(form: FormData): Result<PlayerInput> {
  const errors: FieldErrors = {};

  const name = text(form, "name").replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 40) errors.name = "Enter a name (up to 40 letters).";

  const foursomeRaw = text(form, "foursome");
  if (foursomeRaw !== "1" && foursomeRaw !== "2") errors.foursome = "Pick foursome 1 or 2.";

  const hasIndex = text(form, "handicapType") !== "manual";
  let handicapIndex: number | null = null;
  let averageScore: number | null = null;
  if (hasIndex) {
    const raw = text(form, "handicapIndex").replace(/^\+/, "-"); // golfers write plus handicaps as +2.1
    handicapIndex = num(raw);
    if (!(handicapIndex >= -10 && handicapIndex <= 54)) {
      errors.handicapIndex = "Handicap Index is -10 to 54, like 12.4. Write a plus handicap as +2.1.";
    } else if (Math.round(handicapIndex * 10) !== handicapIndex * 10) {
      errors.handicapIndex = "Use one decimal place, like 12.4.";
    }
  } else {
    averageScore = num(text(form, "averageScore"));
    if (!Number.isInteger(averageScore) || averageScore < 54 || averageScore > 160) {
      errors.averageScore = "Enter their usual 18-hole score, like 102.";
    }
  }

  const teamRaw = text(form, "nassauTeam");
  const nassauTeam = teamRaw === "A" || teamRaw === "B" ? teamRaw : null;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { name, foursome: foursomeRaw === "1" ? 1 : 2, handicapIndex, averageScore, nassauTeam },
  };
}

/** The manual course handicap from a usual score: 90% of the score over par, 0 to 36. */
export function manualFromAverage(averageScore: number, par: number): number {
  return manualCourseHandicap(averageScore - par);
}

/** Course handicap for one player on this course: from their index, or their manual handicap. */
export function playerCourseHandicap(
  player: { handicapIndex: number | null; manualCourseHandicap: number | null },
  course: Course,
): number {
  if (player.handicapIndex !== null) {
    return courseHandicap(player.handicapIndex, course.slope, course.courseRating, course.par);
  }
  return player.manualCourseHandicap ?? 0;
}

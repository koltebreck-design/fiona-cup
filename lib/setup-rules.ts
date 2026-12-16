// Rules for the Setup and Players forms. Pure functions, so they are easy to test
// (tests/setup-rules.test.ts) and the server runs the exact same checks.

import { courseHandicap, halfHandicap, manualCourseHandicap, nineHoleCourseHandicap } from "./scoring";
import { cleanStart, isHolesPlayed, playedPar, type HolesPlayed } from "./round-holes";

export type FieldErrors = Record<string, string>;
export type Result<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

/** `yards` is optional: blank when the course was typed in without lengths. */
export type HoleInput = { number: number; par: number; strokeIndex: number; yards?: number | null };

export type RoundKind = "cup" | "regular";

export const MAX_FOURSOMES = 50;
export const FOURSOME_SIZE = 4;

export type EventInput = {
  kind: RoundKind;
  /** Taken from the date, so it can never disagree with it. */
  year: number;
  playDate: string; // YYYY-MM-DD
  firstTee: string | null; // HH:MM
  joinCode: string;
  courseName: string;
  tees: string;
  courseRating: number;
  slope: number;
  holes: HoleInput[];
  /** All 18, the front 9 or the back 9 (lib/round-holes.ts). */
  holesPlayed: HolesPlayed;
  /** The hole the round starts on, one of the holes played. */
  startHole: number;
  skinsOn: boolean;
  closestToPinOn: boolean;
  snakeOn: boolean;
  nassauOn: boolean;
  beerPuttOn: boolean;
};

/**
 * `par` is the 18-hole par (a usual score is always for 18). `nine` is set when the round plays
 * only nine holes: its par, for the 9-hole course handicap.
 */
export type Course = { slope: number; courseRating: number; par: number; nine?: { par: number } | null };

/** The Course for a round: the 18-hole numbers, plus the nine's par when it plays nine. */
export function roundCourse(
  base: { slope: number; courseRating: number; par: number },
  holesPlayed: HolesPlayed,
  holes: Array<{ number: number; par: number }>,
): Course {
  return { ...base, nine: holesPlayed === "all" ? null : { par: playedPar(holes, holesPlayed) } };
}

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

/** Reads and checks the Setup form. Hole fields are named par-1..par-18, si-1..si-18 and yards-1..yards-18 (optional). */
export function parseEventForm(form: FormData): Result<EventInput> {
  const errors: FieldErrors = {};

  const kindRaw = text(form, "kind");
  if (kindRaw !== "cup" && kindRaw !== "regular") errors.kind = "Pick Fiona Cup or Regular round.";
  const kind: RoundKind = kindRaw === "cup" ? "cup" : "regular";

  const playDate = text(form, "playDate");
  const year = Number(playDate.slice(0, 4));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(playDate) || Number.isNaN(Date.parse(playDate))) {
    errors.playDate = "Pick the date of the round.";
  } else if (year < 2000 || year > 2100) {
    errors.playDate = "Pick a date between 2000 and 2100.";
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
    const yardsRaw = text(form, `yards-${n}`);
    const yards = yardsRaw === "" ? null : num(yardsRaw);
    if (yards !== null && (!Number.isInteger(yards) || yards < 1 || yards > 999)) {
      errors[`yards-${n}`] = `Hole ${n}: yards is a whole number up to 999, or blank.`;
    }
    holes.push({ number: n, par, strokeIndex, yards });
  }
  const holeErrors = checkStrokeIndexes(holes);
  if (holeErrors) errors.holes = holeErrors;

  const holesRaw = text(form, "holesPlayed") || "all";
  if (!isHolesPlayed(holesRaw)) errors.holesPlayed = "Pick 18 holes, Front 9 or Back 9.";
  const holesPlayed: HolesPlayed = isHolesPlayed(holesRaw) ? holesRaw : "all";
  const startHole = cleanStart(holesPlayed, Number(text(form, "startHole")) || 0);

  const sideGames = Object.fromEntries(SIDE_GAME_FIELDS.map((f) => [f, form.get(f) === "on"])) as Record<
    (typeof SIDE_GAME_FIELDS)[number],
    boolean
  >;
  // Nassau is front 9, back 9 and overall, so it needs all 18.
  if (holesPlayed !== "all") sideGames.nassauOn = false;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { kind, year, playDate, firstTee, joinCode, courseName, tees, courseRating, slope, holes, holesPlayed, startHole, ...sideGames },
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
  foursome: number;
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

  const foursome = num(text(form, "foursome"));
  if (!Number.isInteger(foursome) || foursome < 1 || foursome > MAX_FOURSOMES) errors.foursome = "Pick a foursome.";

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
    value: { name, foursome, handicapIndex, averageScore, nassauTeam },
  };
}

/**
 * The foursomes to offer when adding or moving a player: every foursome in use, plus
 * the next new one. A full foursome is offered only to someone already in it.
 */
export function foursomeChoices(
  roster: Array<{ playerId: string; foursome: number }>,
  playerId: string | null,
): Array<{ foursome: number; count: number; full: boolean; isNew: boolean }> {
  const counts = new Map<number, number>();
  for (const p of roster) counts.set(p.foursome, (counts.get(p.foursome) ?? 0) + 1);
  const used = [...counts.keys()].sort((a, b) => a - b);
  const next = Math.min(MAX_FOURSOMES, (used.at(-1) ?? 0) + 1);
  const mine = roster.find((p) => p.playerId === playerId)?.foursome;
  const out = used.map((f) => {
    const count = counts.get(f)!;
    return { foursome: f, count, full: count >= FOURSOME_SIZE && f !== mine, isNew: false };
  });
  if (!counts.has(next)) out.push({ foursome: next, count: 0, full: false, isNew: true });
  return out;
}

/** The manual course handicap from a usual score: 90% of the score over par, 0 to 36. */
export function manualFromAverage(averageScore: number, par: number): number {
  return manualCourseHandicap(averageScore - par);
}

/**
 * Course handicap for one player on this course: from their index, or their manual handicap.
 * On nine holes it is the 9-hole course handicap (half the index, half the rating), or half the manual one.
 */
export function playerCourseHandicap(
  player: { handicapIndex: number | null; manualCourseHandicap: number | null },
  course: Course,
): number {
  if (player.handicapIndex !== null) {
    return course.nine
      ? nineHoleCourseHandicap(player.handicapIndex, course.slope, course.courseRating, course.nine.par)
      : courseHandicap(player.handicapIndex, course.slope, course.courseRating, course.par);
  }
  const manual = player.manualCourseHandicap ?? 0;
  return course.nine ? halfHandicap(manual) : manual;
}

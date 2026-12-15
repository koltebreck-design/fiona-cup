// Course data from GolfCourseAPI (golfcourseapi.com), turned into what the Setup form needs.
// Plain functions with no network, tested in tests/course-data.test.ts. The lookups
// themselves are in lib/course-api.ts.

/** One hole as GolfCourseAPI sends it. `handicap` is the stroke index (1 = hardest). */
export type ApiHole = { par?: number; yardage?: number; handicap?: number };

/** One set of tees as GolfCourseAPI sends it. */
export type ApiTee = {
  tee_name?: string;
  course_rating?: number;
  slope_rating?: number;
  par_total?: number;
  total_yards?: number;
  number_of_holes?: number;
  holes?: ApiHole[];
};

export type ApiLocation = {
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
};

/** A course as GolfCourseAPI sends it from /v1/courses/{id}. */
export type ApiCourse = {
  id: string;
  club_name?: string;
  course_name?: string;
  location?: ApiLocation;
  tees?: { male?: ApiTee[]; female?: ApiTee[] };
};

/** A search result as GolfCourseAPI sends it from /v1/search (tees are only counted). */
export type ApiCourseSummary = Omit<ApiCourse, "tees">;

/** A course in the picker's list. */
export type CourseHit = { id: string; name: string; place: string };

/** What picking a set of tees fills in on the Setup form. */
export type TeeFill = {
  courseName: string;
  tees: string;
  courseRating: string;
  slope: string;
  pars: string[]; // 18
  strokeIndexes: string[]; // 18, blank where the data has none
  yards: string[]; // 18, blank where the data has none
};

/** One set of tees in the picker. `fill` is missing when the app can't use these tees. */
export type TeeChoice = {
  key: string;
  name: string;
  gender: "Men's" | "Women's";
  detail: string;
  fill?: TeeFill;
  /** Why the tees can't be used, or what still needs typing in. */
  note?: string;
};

/** The name to show and save: "Langdon Farms Golf Club", or "Pinehurst Resort · No. 2". */
export function courseLabel(c: { club_name?: string; course_name?: string }): string {
  const club = (c.club_name ?? "").trim();
  const course = (c.course_name ?? "").trim();
  if (!club) return course || "Unnamed course";
  if (!course || club.toLowerCase().includes(course.toLowerCase())) return club;
  if (course.toLowerCase().includes(club.toLowerCase())) return course;
  return `${club} · ${course}`;
}

/** "Aurora, OR" in the US, "Upminster, United Kingdom" elsewhere. */
export function placeLabel(loc: ApiLocation | undefined): string {
  if (!loc) return "";
  const us = !loc.country || /^(united states|usa|us)$/i.test(loc.country.trim());
  const parts = [loc.city, us ? loc.state : loc.country].map((p) => (p ?? "").trim()).filter(Boolean);
  return parts.join(", ");
}

export function courseHit(c: ApiCourseSummary): CourseHit {
  return { id: c.id, name: courseLabel(c), place: placeLabel(c.location) };
}

/** True when the 18 stroke indexes are 1 to 18, each once. */
function fullStrokeIndexes(sis: (number | undefined)[]): boolean {
  if (sis.length !== 18) return false;
  const seen = new Set(sis);
  return seen.size === 18 && sis.every((s) => Number.isInteger(s) && s! >= 1 && s! <= 18);
}

/** Every set of tees on a course, men's first, longest first, with what each would fill in. */
export function teeChoices(course: ApiCourse): TeeChoice[] {
  const name = courseLabel(course);
  const groups: Array<["Men's" | "Women's", ApiTee[]]> = [
    ["Men's", course.tees?.male ?? []],
    ["Women's", course.tees?.female ?? []],
  ];
  return groups.flatMap(([gender, tees]) =>
    [...tees]
      .sort((a, b) => (b.total_yards ?? 0) - (a.total_yards ?? 0))
      .map((t, i) => teeChoice(name, gender, t, `${gender}-${i}`)),
  );
}

function teeChoice(courseName: string, gender: "Men's" | "Women's", t: ApiTee, key: string): TeeChoice {
  const teeName = (t.tee_name ?? "").trim() || "Tees";
  const holes = t.holes ?? [];
  const bits = [
    t.total_yards ? `${t.total_yards.toLocaleString("en-US")} yds` : null,
    t.par_total ? `Par ${t.par_total}` : null,
    t.course_rating && t.slope_rating ? `${t.course_rating.toFixed(1)} / ${t.slope_rating}` : null,
  ].filter(Boolean);
  const choice: TeeChoice = { key, name: teeName, gender, detail: bits.join(" · ") };

  if (holes.length !== 18) {
    return { ...choice, note: `${holes.length || "No"} holes listed. The app needs all 18, so type these in yourself.` };
  }
  const pars = holes.map((h) => h.par);
  if (!pars.every((p) => Number.isInteger(p) && p! >= 3 && p! <= 6)) {
    return { ...choice, note: "Some hole pars are missing, so type these in yourself." };
  }
  const rating = t.course_rating;
  const slope = t.slope_rating;
  const sis = holes.map((h) => h.handicap);
  const hasSis = fullStrokeIndexes(sis);
  const fill: TeeFill = {
    courseName,
    tees: gender === "Women's" ? `${teeName} (women's)` : teeName,
    courseRating: rating && rating >= 50 && rating <= 90 ? rating.toFixed(1) : "",
    slope: slope && Number.isInteger(slope) && slope >= 55 && slope <= 155 ? String(slope) : "",
    pars: pars.map(String),
    strokeIndexes: hasSis ? sis.map(String) : Array(18).fill(""),
    yards: holes.map((h) => (h.yardage && Number.isInteger(h.yardage) && h.yardage >= 1 && h.yardage <= 999 ? String(h.yardage) : "")),
  };
  const missing = [
    !fill.courseRating && "course rating",
    !fill.slope && "slope",
    !hasSis && "stroke index",
  ].filter(Boolean) as string[];
  return {
    ...choice,
    fill,
    note: missing.length ? `No ${listWords(missing)} listed: copy it from the scorecard.` : undefined,
  };
}

function listWords(words: string[]): string {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`;
}

/** A search box entry worth sending: 3 to 60 characters once trimmed. */
export function cleanCourseQuery(q: string): string | null {
  const s = q.replace(/\s+/g, " ").trim();
  return s.length >= 3 && s.length <= 60 ? s : null;
}

import { describe, expect, it } from "vitest";
import { cleanCourseQuery, courseLabel, placeLabel, teeChoices, type ApiCourse, type ApiHole } from "../lib/course-data";

const PARS = [4, 4, 3, 4, 4, 3, 5, 4, 4, 4, 5, 4, 3, 4, 4, 4, 3, 5];
const SIS = [13, 11, 17, 9, 7, 15, 3, 1, 5, 12, 2, 4, 18, 14, 10, 8, 16, 6];
const holes = (sis: (number | undefined)[] = SIS): ApiHole[] => PARS.map((par, i) => ({ par, yardage: 400, handicap: sis[i] }));

const langdon: ApiCourse = {
  id: "cb3p2qg7",
  club_name: "Langdon Farms Golf Club",
  course_name: "Langdon Farms Golf Club",
  location: { city: "Aurora", state: "OR", country: "United States" },
  tees: {
    male: [
      { tee_name: "Six", course_rating: 70.4, slope_rating: 121, par_total: 71, total_yards: 6234, number_of_holes: 18, holes: holes() },
      { tee_name: "Eight", course_rating: 73.7, slope_rating: 128, par_total: 71, total_yards: 6931, number_of_holes: 18, holes: holes() },
    ],
    female: [{ tee_name: "Five", course_rating: 75.3, slope_rating: 131, par_total: 71, total_yards: 6052, number_of_holes: 18, holes: holes() }],
  },
};

describe("courseLabel", () => {
  it("uses one name when the club and course match", () => {
    expect(courseLabel(langdon)).toBe("Langdon Farms Golf Club");
  });
  it("keeps the longer name when one holds the other", () => {
    expect(courseLabel({ club_name: "Langdon Hills Golf Club", course_name: "Langdon Hills" })).toBe("Langdon Hills Golf Club");
  });
  it("joins a club and a different course", () => {
    expect(courseLabel({ club_name: "Pinehurst Resort", course_name: "No. 2" })).toBe("Pinehurst Resort · No. 2");
  });
});

describe("placeLabel", () => {
  it("shows the state in the US and the country elsewhere", () => {
    expect(placeLabel(langdon.location)).toBe("Aurora, OR");
    expect(placeLabel({ city: "Upminster", state: "ESS", country: "United Kingdom" })).toBe("Upminster, United Kingdom");
    expect(placeLabel(undefined)).toBe("");
  });
});

describe("teeChoices", () => {
  it("lists men's tees longest first, then women's", () => {
    const tees = teeChoices(langdon);
    expect(tees.map((t) => `${t.gender} ${t.name}`)).toEqual(["Men's Eight", "Men's Six", "Women's Five"]);
    expect(tees[0].detail).toBe("6,931 yds · Par 71 · 73.7 / 128");
  });

  it("fills in the course, tees, rating, slope and all 18 holes", () => {
    const fill = teeChoices(langdon)[0].fill!;
    expect(fill).toEqual({
      courseName: "Langdon Farms Golf Club",
      tees: "Eight",
      courseRating: "73.7",
      slope: "128",
      pars: PARS.map(String),
      strokeIndexes: SIS.map(String),
      yards: Array(18).fill("400"),
    });
  });

  it("leaves a hole's yards blank when the data has none or it can't be right", () => {
    const h = holes();
    h[0] = { ...h[0], yardage: undefined };
    h[1] = { ...h[1], yardage: 0 };
    h[2] = { ...h[2], yardage: 1200 };
    const t = teeChoices({ id: "x", club_name: "C", tees: { male: [{ tee_name: "W", course_rating: 70, slope_rating: 120, holes: h }] } })[0];
    expect(t.fill!.yards.slice(0, 4)).toEqual(["", "", "", "400"]);
  });

  it("marks women's tees in the tee name", () => {
    expect(teeChoices(langdon)[2].fill!.tees).toBe("Five (women's)");
  });

  it("leaves stroke index blank when it isn't 1 to 18 once each", () => {
    const dup = [...SIS];
    dup[1] = 13;
    const t = teeChoices({ id: "x", club_name: "C", tees: { male: [{ tee_name: "W", course_rating: 70, slope_rating: 120, holes: holes(dup) }] } })[0];
    expect(t.fill!.strokeIndexes).toEqual(Array(18).fill(""));
    expect(t.note).toBe("No stroke index listed: copy it from the scorecard.");
  });

  it("leaves out a rating or slope that can't be right", () => {
    const t = teeChoices({ id: "x", club_name: "C", tees: { male: [{ tee_name: "W", course_rating: 0, slope_rating: 300, holes: holes() }] } })[0];
    expect(t.fill!.courseRating).toBe("");
    expect(t.fill!.slope).toBe("");
    expect(t.note).toBe("No course rating or slope listed: copy it from the scorecard.");
  });

  it("can't fill 9-hole tees or tees with a missing par", () => {
    const nine = teeChoices({ id: "x", club_name: "C", tees: { male: [{ tee_name: "Nine", holes: holes().slice(0, 9) }] } })[0];
    expect(nine.fill).toBeUndefined();
    expect(nine.note).toMatch(/9 holes listed/);
    const gap = holes();
    gap[4] = { yardage: 300 };
    const t = teeChoices({ id: "x", club_name: "C", tees: { male: [{ tee_name: "W", holes: gap }] } })[0];
    expect(t.fill).toBeUndefined();
  });
});

describe("cleanCourseQuery", () => {
  it("needs 3 to 60 characters", () => {
    expect(cleanCourseQuery("  langdon   farms ")).toBe("langdon farms");
    expect(cleanCourseQuery("la")).toBeNull();
    expect(cleanCourseQuery("x".repeat(61))).toBeNull();
  });
});

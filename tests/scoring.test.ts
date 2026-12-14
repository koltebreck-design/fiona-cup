import { describe, expect, it } from "vitest";
import {
  adjustedGross,
  countback,
  courseHandicap,
  formatToPar,
  manualCourseHandicap,
  netOnHole,
  scoreName,
  strokesOnHole,
} from "@/lib/scoring";

describe("course handicap = Index x (Slope / 113) + (Course Rating - Par), rounded", () => {
  it("works out a normal handicap", () => {
    // 12.5 x 125/113 = 13.83, + (70.4 - 72) = 12.23 → 12
    expect(courseHandicap(12.5, 125, 70.4, 72)).toBe(12);
  });

  it("uses slope 113 as 'average', so the index passes through", () => {
    expect(courseHandicap(18, 113, 72, 72)).toBe(18);
  });

  it("rounds .5 up", () => {
    expect(courseHandicap(10, 113, 72.5, 72)).toBe(11);
    expect(courseHandicap(10, 113, 71.5, 72)).toBe(10); // 9.5 → 10
  });

  it("isn't fooled by tiny computer rounding errors", () => {
    // 5.2 x 113/113 + (68.3 - 72) is 1.5 on paper but 1.4999999999999973 in a computer,
    // which plain rounding would turn into 1.
    expect(courseHandicap(5.2, 113, 68.3, 72)).toBe(2);
  });

  it("handles a plus handicap", () => {
    // -2.0 x 130/113 = -2.30, + (73.1 - 72) = -1.2 → -1
    expect(courseHandicap(-2, 130, 73.1, 72)).toBe(-1);
  });

  it("handles the highest index on the hardest course", () => {
    expect(courseHandicap(54, 155, 80, 72)).toBe(82);
  });
});

describe("manual course handicap: 90% of average over par, capped at 36", () => {
  it("takes 90%", () => {
    expect(manualCourseHandicap(30)).toBe(27);
    expect(manualCourseHandicap(31)).toBe(28); // 27.9 → 28
  });

  it("caps at 36", () => {
    expect(manualCourseHandicap(40)).toBe(36);
    expect(manualCourseHandicap(80)).toBe(36);
  });

  it("never goes below 0", () => {
    expect(manualCourseHandicap(-3)).toBe(0);
  });
});

describe("strokes received per hole, by stroke index", () => {
  const strokesOnCourse = (hcp: number) =>
    Array.from({ length: 18 }, (_, i) => strokesOnHole(hcp, i + 1)).reduce((a, b) => a + b, 0);

  it("gives a 0 handicap no strokes", () => {
    expect(strokesOnHole(0, 1)).toBe(0);
  });

  it("gives a 5 handicap one stroke on the 5 hardest holes", () => {
    expect([1, 2, 3, 4, 5].map((si) => strokesOnHole(5, si))).toEqual([1, 1, 1, 1, 1]);
    expect(strokesOnHole(5, 6)).toBe(0);
    expect(strokesOnHole(5, 18)).toBe(0);
  });

  it("gives an 18 handicap one stroke on every hole", () => {
    expect(strokesOnHole(18, 1)).toBe(1);
    expect(strokesOnHole(18, 18)).toBe(1);
  });

  it("gives second strokes above 18: a 20 gets two on SI 1 and 2", () => {
    expect(strokesOnHole(20, 1)).toBe(2);
    expect(strokesOnHole(20, 2)).toBe(2);
    expect(strokesOnHole(20, 3)).toBe(1);
    expect(strokesOnHole(20, 18)).toBe(1);
  });

  it("gives third strokes above 36", () => {
    expect(strokesOnHole(38, 1)).toBe(3);
    expect(strokesOnHole(38, 3)).toBe(2);
  });

  it("gives back strokes on the easiest holes for a plus handicap", () => {
    expect(strokesOnHole(-2, 18)).toBe(-1);
    expect(strokesOnHole(-2, 17)).toBe(-1);
    expect(strokesOnHole(-2, 16)).toBe(0);
    expect(strokesOnHole(-2, 1)).toBe(0);
  });

  it("always hands out exactly the course handicap over 18 holes", () => {
    for (const hcp of [-3, 0, 1, 9, 17, 18, 19, 28, 36, 37, 54]) {
      expect(strokesOnCourse(hcp)).toBe(hcp);
    }
  });
});

describe("net double bogey: no hole counts worse than par + 2 + strokes received", () => {
  it("caps a blow-up hole", () => {
    expect(adjustedGross(9, 4, 1)).toBe(7);
  });

  it("leaves a normal score alone", () => {
    expect(adjustedGross(5, 4, 1)).toBe(5);
    expect(adjustedGross(7, 4, 1)).toBe(7); // exactly net double bogey
  });

  it("works with no strokes, and with a plus handicap", () => {
    expect(adjustedGross(8, 4, 0)).toBe(6);
    expect(adjustedGross(8, 4, -1)).toBe(5);
  });

  it("gives the net score after the cap", () => {
    const hole = { number: 1, par: 4, strokeIndex: 1 };
    expect(netOnHole(5, hole, 18)).toBe(4); // 1 stroke
    expect(netOnHole(10, hole, 18)).toBe(6); // capped at 7, minus 1 stroke
    expect(netOnHole(4, hole, 20)).toBe(2); // 2 strokes on SI 1
  });
});

describe("tie-breaks: back 9, then last 6, last 3 and the 18th, all net", () => {
  const round = (front: number, back: number[]) => [...Array(9).fill(front), ...back];
  const even = Array(9).fill(4);

  it("decides on the back 9", () => {
    const a = round(5, [4, 4, 4, 4, 4, 4, 4, 4, 3]); // back 35
    const b = round(4, even); // back 36
    expect(countback(a, b)).toBeLessThan(0); // a wins
  });

  it("then the last 6", () => {
    const a = round(4, [5, 4, 4, 4, 4, 4, 4, 4, 3]); // back 36, last 6 = 23
    const b = round(4, even); // back 36, last 6 = 24
    expect(countback(a, b)).toBeLessThan(0);
  });

  it("then the last 3", () => {
    const a = round(4, [4, 4, 4, 5, 4, 4, 4, 4, 3]); // last 6 equal, last 3 = 11
    const b = round(4, even); // last 3 = 12
    expect(countback(a, b)).toBeLessThan(0);
  });

  it("then the 18th", () => {
    const a = round(4, [4, 4, 4, 4, 4, 4, 5, 4, 3]); // last 3 equal (12), 18th = 3
    const b = round(4, even);
    expect(countback(a, b)).toBeLessThan(0);
  });

  it("says 0 when everything matches", () => {
    expect(countback(round(4, even), round(4, even))).toBe(0);
  });
});

describe("display helpers", () => {
  it("writes scores to par", () => {
    expect(formatToPar(0)).toBe("E");
    expect(formatToPar(3)).toBe("+3");
    expect(formatToPar(-2)).toBe("−2");
  });

  it("names scores", () => {
    expect(scoreName(3, 4)).toBe("Birdie");
    expect(scoreName(6, 4)).toBe("Double");
    expect(scoreName(9, 4)).toBe("Triple+");
  });
});

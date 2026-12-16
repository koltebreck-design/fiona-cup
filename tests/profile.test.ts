import { describe, expect, it } from "vitest";
import { makeProfilePass, readProfilePass } from "@/lib/profile-pass";
import { COLOR_GROUPS, COLOR_NAMES, PROFILE_COLORS, checkProfile, cleanCode, cleanEmail, formatIndex, initials, joinIndexText, splitIndexText } from "@/lib/profile-rules";

const KEY = "test-key";
const NOW = 1_800_000_000_000;
const ID = "5b1d7f3e-8c1a-4d2e-9f00-1234567890ab";

describe("profile pass", () => {
  it("reads back the account id", () => {
    expect(readProfilePass(makeProfilePass(ID, KEY, NOW), KEY, NOW + 1000)).toBe(ID);
  });
  it("expires after 90 days", () => {
    const pass = makeProfilePass(ID, KEY, NOW);
    expect(readProfilePass(pass, KEY, NOW + 89 * 864e5)).toBe(ID);
    expect(readProfilePass(pass, KEY, NOW + 91 * 864e5)).toBeNull();
  });
  it("can't be faked, moved or signed with another key", () => {
    const pass = makeProfilePass(ID, KEY, NOW);
    expect(readProfilePass(pass, "other", NOW)).toBeNull();
    expect(readProfilePass(pass.replace(ID, "someone-else"), KEY, NOW)).toBeNull();
    const [id, , sig] = pass.split(".");
    expect(readProfilePass(`${id}.${NOW + 999 * 864e5}.${sig}`, KEY, NOW)).toBeNull();
    expect(readProfilePass(undefined, KEY, NOW)).toBeNull();
    expect(readProfilePass("junk", KEY, NOW)).toBeNull();
  });
});

describe("profile form", () => {
  it("accepts a full profile and tidies spaces", () => {
    expect(checkProfile({ displayName: "  Kolte   Breck ", nickname: " Big Swing ", handicapIndex: "12.4", color: "sky" })).toEqual({
      ok: true,
      value: { displayName: "Kolte Breck", nickname: "Big Swing", handicapIndex: 12.4, color: "sky" },
    });
  });
  it("leaves nickname and handicap blank when empty", () => {
    const r = checkProfile({ displayName: "Sam", nickname: "", handicapIndex: "", color: "gold" });
    expect(r).toEqual({ ok: true, value: { displayName: "Sam", nickname: null, handicapIndex: null, color: "gold" } });
  });
  it("stores a plus handicap below zero", () => {
    const r = checkProfile({ displayName: "Sam", handicapIndex: "+2.1", color: "teal" });
    expect(r.ok && r.value.handicapIndex).toBe(-2.1);
  });
  it("explains each problem", () => {
    const r = checkProfile({ displayName: " ", nickname: "x".repeat(25), handicapIndex: "60", color: "plaid" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["color", "displayName", "handicapIndex", "nickname"]);
  });
  it("takes the bold, metallic and gradient colors, and nothing made up", () => {
    for (const color of ["pink", "chartreuse", "red", "chrome", "gold-leaf", "bronze", "aqua", "sunset", "aurora"]) {
      expect(checkProfile({ displayName: "Sam", color }).ok).toBe(true);
    }
    expect(checkProfile({ displayName: "Sam", color: "neon" }).ok).toBe(false);
  });
  it("lists every color once, in its picker group", () => {
    expect(PROFILE_COLORS).toHaveLength(17);
    expect(new Set(PROFILE_COLORS).size).toBe(PROFILE_COLORS.length);
    expect(COLOR_GROUPS.map((g) => g.name)).toEqual(["Classic", "Bold", "Metallic", "Gradient"]);
    for (const c of PROFILE_COLORS) expect(COLOR_NAMES[c]).toBeTruthy();
  });
});

describe("sign-in boxes", () => {
  it("checks the email", () => {
    expect(cleanEmail(" Sam@Example.COM ")).toBe("sam@example.com");
    expect(cleanEmail("sam@")).toBeNull();
  });
  it("checks the code", () => {
    expect(cleanCode("123 456")).toBe("123456");
    expect(cleanCode("12345")).toBeNull();
    expect(cleanCode("12a456")).toBeNull();
  });
});

describe("display helpers", () => {
  it("writes handicaps the golf way", () => {
    expect(formatIndex(12.4)).toBe("12.4");
    expect(formatIndex(-2.1)).toBe("+2.1");
    expect(formatIndex(0)).toBe("0.0");
    expect(formatIndex(null)).toBe("–");
  });
  it("makes initials", () => {
    expect(initials("Kolte Breck")).toBe("KB");
    expect(initials("sam")).toBe("SA");
    expect(initials("Mary Jo Smith")).toBe("MS");
    expect(initials("  ")).toBe("?");
  });
});

describe("handicap box with a + button", () => {
  it("splits a plus handicap into the + and the number", () => {
    expect(splitIndexText("+2.1")).toEqual({ plus: true, digits: "2.1" });
    expect(splitIndexText("-2.1")).toEqual({ plus: true, digits: "2.1" });
    expect(splitIndexText("12.4")).toEqual({ plus: false, digits: "12.4" });
    expect(splitIndexText("")).toEqual({ plus: false, digits: "" });
  });
  it("keeps only digits and one decimal point", () => {
    expect(splitIndexText("1,5").digits).toBe("1.5");
    expect(splitIndexText("1.2.3").digits).toBe("1.23");
    expect(splitIndexText("ab7").digits).toBe("7");
  });
  it("joins them back the way the form checks expect", () => {
    expect(joinIndexText(true, "2.1")).toBe("+2.1");
    expect(joinIndexText(false, "12.4")).toBe("12.4");
    expect(joinIndexText(true, "")).toBe("+"); // + tapped first, number still to come
    expect(splitIndexText("+")).toEqual({ plus: true, digits: "" });
    expect(checkProfile({ displayName: "Al", handicapIndex: joinIndexText(true, "2.1"), color: "teal" })).toMatchObject({ ok: true, value: { handicapIndex: -2.1 } });
  });
});

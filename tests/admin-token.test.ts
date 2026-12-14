import { describe, expect, it } from "vitest";
import { isValidAdminPass, makeAdminPass, sameCode } from "@/lib/admin-token";

const KEY = "12345678:server-secret";
const NOW = Date.UTC(2026, 11, 14);
const DAY = 24 * 60 * 60 * 1000;

describe("admin pass", () => {
  it("is valid right after unlocking", () => {
    expect(isValidAdminPass(makeAdminPass(KEY, NOW), KEY, NOW)).toBe(true);
  });

  it("still works on the day of the round", () => {
    expect(isValidAdminPass(makeAdminPass(KEY, NOW), KEY, NOW + 13 * DAY)).toBe(true);
  });

  it("expires after 30 days", () => {
    expect(isValidAdminPass(makeAdminPass(KEY, NOW), KEY, NOW + 31 * DAY)).toBe(false);
  });

  it("stops working when the admin code changes", () => {
    expect(isValidAdminPass(makeAdminPass(KEY, NOW), "87654321:server-secret", NOW)).toBe(false);
  });

  it("can't be extended by editing the date", () => {
    const [, sig] = makeAdminPass(KEY, NOW).split(".");
    const forged = `${NOW + 365 * DAY}.${sig}`;
    expect(isValidAdminPass(forged, KEY, NOW)).toBe(false);
  });

  it("rejects missing or junk passes", () => {
    for (const junk of [undefined, "", "abc", "123.", ".sig", "NaN.x"]) {
      expect(isValidAdminPass(junk, KEY, NOW)).toBe(false);
    }
  });
});

describe("code comparison", () => {
  it("matches only the exact code", () => {
    expect(sameCode("12345678", "12345678")).toBe(true);
    expect(sameCode("12345679", "12345678")).toBe(false);
    expect(sameCode("1234567", "12345678")).toBe(false);
    expect(sameCode("", "12345678")).toBe(false);
  });
});

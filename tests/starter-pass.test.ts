import { describe, expect, it } from "vitest";
import { addToStarterPass, canDeleteRound, readStarterPass } from "@/lib/starter-pass";

const KEY = "k";

describe("starter pass", () => {
  it("remembers the rounds this phone started, newest first", () => {
    let pass = addToStarterPass(undefined, "a", KEY);
    pass = addToStarterPass(pass, "b", KEY);
    pass = addToStarterPass(pass, "a", KEY);
    expect(readStarterPass(pass, KEY)).toEqual(["a", "b"]);
  });
  it("keeps only the last five", () => {
    let pass: string | undefined;
    for (const id of ["1", "2", "3", "4", "5", "6"]) pass = addToStarterPass(pass, id, KEY);
    expect(readStarterPass(pass, KEY)).toEqual(["6", "5", "4", "3", "2"]);
  });
  it("ignores rounds it didn't sign", () => {
    const pass = addToStarterPass(undefined, "a", KEY);
    const sig = pass.split(".")[1];
    expect(readStarterPass(`b.${sig}`, KEY)).toEqual([]);
    expect(readStarterPass(pass, "other")).toEqual([]);
    expect(readStarterPass("junk", KEY)).toEqual([]);
  });
});

describe("who can delete a round", () => {
  const live = { id: "r", status: "live" as const, createdBy: "u1" };
  const nobody = { admin: false, startedHere: [], userId: null };
  it("lets the phone that started it delete it", () => {
    expect(canDeleteRound(live, { ...nobody, startedHere: ["r"] }).ok).toBe(true);
  });
  it("lets the signed-in person who started it delete it from any phone", () => {
    expect(canDeleteRound(live, { ...nobody, userId: "u1" }).ok).toBe(true);
  });
  it("lets an admin delete it", () => {
    expect(canDeleteRound(live, { ...nobody, admin: true }).ok).toBe(true);
  });
  it("stops everyone else", () => {
    expect(canDeleteRound(live, { ...nobody, userId: "u2", startedHere: ["other"] }).ok).toBe(false);
    expect(canDeleteRound({ ...live, createdBy: null }, { ...nobody, userId: "u1" }).ok).toBe(false);
  });
  it("never deletes a finished round", () => {
    expect(canDeleteRound({ ...live, status: "final" }, { ...nobody, admin: true }).ok).toBe(false);
  });
  it("allows a round that's still getting ready", () => {
    expect(canDeleteRound({ ...live, status: "setup" }, { ...nobody, startedHere: ["r"] }).ok).toBe(true);
  });
});

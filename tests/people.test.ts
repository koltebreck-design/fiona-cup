import { describe, expect, it } from "vitest";
import { friendsToAdd, personStats, searchPeople, type Person } from "../lib/people";
import type { HistoryRound } from "../lib/history";

const person = (id: string, displayName: string, extra: Partial<Person> = {}): Person => ({
  id,
  displayName,
  nickname: null,
  handicapIndex: null,
  color: "teal",
  photoUrl: null,
  persona: null,
  playerId: null,
  ...extra,
});

const people = [
  person("1", "Josh Brown", { nickname: "Bomber" }),
  person("2", "kolte Breck"),
  person("3", "José Ruiz"),
  person("4", "Amy Lee"),
];

describe("searchPeople", () => {
  it("lists everyone A to Z when the search is blank", () => {
    expect(searchPeople(people, "  ").map((p) => p.displayName)).toEqual(["Amy Lee", "José Ruiz", "Josh Brown", "kolte Breck"]);
  });
  it("matches the start of any word in the name, ignoring case", () => {
    expect(searchPeople(people, "BR").map((p) => p.id)).toEqual(["1", "2"]);
    expect(searchPeople(people, "rown")).toEqual([]);
  });
  it("needs every word typed to match", () => {
    expect(searchPeople(people, "jo br").map((p) => p.id)).toEqual(["1"]);
  });
  it("matches nicknames and ignores accents", () => {
    expect(searchPeople(people, "bomb").map((p) => p.id)).toEqual(["1"]);
    expect(searchPeople(people, "jose").map((p) => p.id)).toEqual(["3"]);
  });
});

describe("friendsToAdd", () => {
  const friends = [person("b", "Bea", { playerId: "pb" }), person("a", "Al", { playerId: "pa" }), person("c", "Cy")];
  it("leaves out friends already in the round, A to Z", () => {
    expect(friendsToAdd(friends, ["pb"], null).map((f) => f.id)).toEqual(["a", "c"]);
  });
  it("keeps friends who haven't played yet and never lists you", () => {
    expect(friendsToAdd(friends, [], "a").map((f) => f.id)).toEqual(["b", "c"]);
  });
});

describe("personStats", () => {
  const round = (gross: number, holesPlayed: number): HistoryRound => ({
    eventId: `${gross}-${holesPlayed}`,
    kind: "regular",
    year: 2026,
    date: "2026-06-01",
    course: "Langdon Farms",
    status: "final",
    holesPlayed,
    roundLength: 18,
    gross,
    toPar: null,
    won: false,
  });
  it("counts rounds with a score and uses only full 18s for best and average", () => {
    const s = personStats([round(90, 18), round(85, 18), round(40, 9), round(0, 0)], [2024, 2026, 2024], [2025]);
    expect(s).toEqual({ rounds: 3, best: 85, average: 87.5, cupWins: [2026, 2024], fionaYears: [2025] });
  });
  it("has no best or average before a full round", () => {
    expect(personStats([round(40, 9)], [], [])).toMatchObject({ rounds: 1, best: null, average: null });
  });
});

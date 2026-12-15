import { describe, expect, it } from "vitest";
import type { Hole } from "@/lib/scoring";
import type { GamePlayer } from "@/lib/side-games";
import { wrapUp, type WrapUpInput } from "@/lib/wrap-up";

const holes: Hole[] = Array.from({ length: 18 }, (_, i) => ({ number: i + 1, par: i === 2 ? 3 : 4, strokeIndex: i + 1 }));
const players: GamePlayer[] = ["Ann", "Bo", "Cy"].map((name) => ({ id: name.toLowerCase(), name, courseHcp: 0, foursome: 1, nassauTeam: null }));
// Ann shoots all pars except a birdie on 1; Bo all pars; Cy bogeys everything.
const scores = holes.flatMap((h) => [
  { playerId: "ann", holeNumber: h.number, gross: h.number === 1 ? 3 : h.par, putts: 2 },
  { playerId: "bo", holeNumber: h.number, gross: h.par, putts: 2 },
  { playerId: "cy", holeNumber: h.number, gross: h.par + 1, putts: h.number === 18 ? 3 : 2 },
]);
const off = { skins: false, closest: false, snake: false, nassau: false };
const base: WrapUpInput = {
  isCup: true,
  holes,
  players,
  scores,
  beerPutts: null,
  closest: null,
  games: off,
  roundTitle: "Fiona Cup 2026",
  when: "Sun, Dec 27 · Langdon Farms",
  reactions: [],
};

describe("wrapUp", () => {
  it("tells the Cup story: intro, winner, Fiona, then the outro", () => {
    const slides = wrapUp(base);
    expect(slides.map((s) => s.id)).toEqual(["intro", "winner", "fiona", "birdies", "outro"]);
    expect(slides[1]).toMatchObject({ kicker: "Wins the Cup", title: "Ann", tag: "cup" });
    expect(slides[2]).toMatchObject({ title: "Cy", glow: true, tag: "fiona" });
  });

  it("calls out last place in a regular round instead of Fiona", () => {
    const slides = wrapUp({ ...base, isCup: false });
    expect(slides.find((s) => s.id === "fiona")).toBeUndefined();
    expect(slides.find((s) => s.id === "last")).toMatchObject({ title: "Cy" });
    expect(slides.find((s) => s.id === "winner")).toMatchObject({ kicker: "Winner", tag: undefined });
  });

  it("adds a slide for each side game that's on, and the most-loved moment", () => {
    const slides = wrapUp({
      ...base,
      games: { ...off, skins: true, snake: true },
      reactions: [
        { momentKey: "birdie:ann:1:3", playerId: "bo", emoji: "fire" },
        { momentKey: "birdie:ann:1:3", playerId: "cy", emoji: "clap" },
      ],
    });
    expect(slides.find((s) => s.id === "skins")).toMatchObject({ title: "Ann", tag: "skins" });
    expect(slides.find((s) => s.id === "snake")).toMatchObject({ title: "Cy", detail: "Last to three-putt, on hole 18" });
    expect(slides.find((s) => s.id === "moment")).toMatchObject({ title: "Ann birdied 1", detail: "2 reactions on the Feed" });
  });
});

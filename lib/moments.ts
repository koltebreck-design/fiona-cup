// The Feed of moments: the round's highlights, built from the scores and side games.
// Each moment has a key that stays the same as long as the moment does, so reactions
// can be saved against it. Pure functions, tested in tests/moments.test.ts.

import { resolveBeerPutts } from "./beer-bank";
import type { BeerPuttRow } from "./data/beer-putts";
import { scoreName, type Hole } from "./scoring";
import { skins, type GamePlayer, type GameScore } from "./side-games";

export type MomentKind = "ace" | "eagle" | "birdie" | "blowup" | "skin" | "beerMade" | "beerMissed";

export type Moment = {
  key: string;
  kind: MomentKind;
  hole: number;
  playerId: string;
  /** "Blake birdied 7" */
  text: string;
  /** "Par 4, made 3" */
  detail: string;
  /** When it happened (ISO), if known; newest moments come first. */
  at: string | null;
};

export type MomentInput = {
  holes: Hole[];
  players: GamePlayer[];
  scores: GameScore[];
  /** Skins on? Then each skin won is a moment. */
  skinsOn: boolean;
  /** null when Beer Putt is off. */
  beerPutts: BeerPuttRow[] | null;
};

/** A blow-up is triple bogey or worse. */
export const BLOWUP_OVER_PAR = 3;

function list(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function moments({ holes, players, scores, skinsOn, beerPutts }: MomentInput): Moment[] {
  const byHole = new Map(holes.map((h) => [h.number, h]));
  const name = new Map(players.map((p) => [p.id, p.name]));
  const inRound = (id: string) => name.has(id);
  const out: Moment[] = [];

  for (const s of scores) {
    const hole = byHole.get(s.holeNumber);
    if (!hole || !inRound(s.playerId)) continue;
    const who = name.get(s.playerId)!;
    const diff = s.gross - hole.par;
    const detail = `Par ${hole.par}, made ${s.gross}`;
    const at = s.updatedAt ?? null;
    let kind: MomentKind | null = null;
    let text = "";
    if (s.gross === 1) {
      kind = "ace";
      text = `${who} made a hole in one on ${hole.number}!`;
    } else if (diff <= -2) {
      kind = "eagle";
      text = `${who} made ${scoreName(s.gross, hole.par) === "Albatross" ? "an albatross" : "an eagle"} on ${hole.number}`;
    } else if (diff === -1) {
      kind = "birdie";
      text = `${who} birdied ${hole.number}`;
    } else if (diff >= BLOWUP_OVER_PAR) {
      kind = "blowup";
      text = `${who} made a ${s.gross} on ${hole.number}. Ouch.`;
    }
    // The score is part of the key: fix a typo and the old moment (and its reactions) goes away.
    if (kind) out.push({ key: `${kind}:${s.playerId}:${hole.number}:${s.gross}`, kind, hole: hole.number, playerId: s.playerId, text, detail, at });
  }

  if (skinsOn && players.length > 0) {
    const when = (hole: number) =>
      scores
        .filter((s) => s.holeNumber === hole && s.updatedAt)
        .map((s) => s.updatedAt!)
        .sort()
        .pop() ?? null;
    for (const h of skins(holes, players, scores).holes) {
      if (!h.winnerId) continue;
      out.push({
        key: `skin:${h.winnerId}:${h.hole}`,
        kind: "skin",
        hole: h.hole,
        playerId: h.winnerId,
        text: `${name.get(h.winnerId)} won ${h.value === 1 ? "a skin" : `${h.value} skins`} on ${h.hole}`,
        detail: h.value > 1 ? `${h.value - 1} carried over` : "Lowest net, all alone",
        at: when(h.hole),
      });
    }
  }

  // Made or missed comes from the putter's putts on that hole (waiting until it's scored).
  for (const b of resolveBeerPutts(beerPutts ?? [], scores)) {
    if (!inRound(b.putterId) || b.made === null) continue;
    const callers = list(b.callerIds.filter(inRound).map((id) => name.get(id)!));
    const who = name.get(b.putterId)!;
    out.push({
      key: `beer:${b.id}:${b.made ? "made" : "missed"}`,
      kind: b.made ? "beerMade" : "beerMissed",
      hole: b.holeNumber,
      playerId: b.putterId,
      text: b.made ? `${who} drained the beer putt on ${b.holeNumber}` : `${who} missed the beer putt on ${b.holeNumber}`,
      detail: callers ? (b.made ? `${callers} owe${b.callerIds.length === 1 ? "s" : ""} a beer` : `${who} owes ${callers}`) : "",
      at: b.createdAt,
    });
  }

  // Newest first; moments with no time go by hole, latest hole first.
  return out.sort((a, b) => (b.at ?? "").localeCompare(a.at ?? "") || b.hole - a.hole || a.key.localeCompare(b.key));
}

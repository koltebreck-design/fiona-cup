// Who gets which leaderboard tag. Each tag shows only when its game is on.
// Pure functions, tested in tests/side-game-tags.test.ts.
//
//   CUP          Cup rounds: in first place (ties share it)
//   FIONA        Cup rounds: in the Fiona spot (highest net)
//   BAR TAB      Beer Putt: owes the most beers
//   SKIN DEALER  Skins: has won the most skins
//   SNIPER       Closest to the Pin: closest on the most par 3s
//   SNAKEBIT     Snake: holding the Snake (last to three-putt)
//   HUSTLER      Nassau: on the team that is up overall in its match

import { barTabIds, beerBank, resolveBeerPutts } from "./beer-bank";
import type { Hole } from "./scoring";
import { nassau, skins, snake, type GamePlayer } from "./side-games";
import type { Board, BoardScore } from "./standings";

export type RowTag = "cup" | "fiona" | "barTab" | "skins" | "sniper" | "snake" | "hustler";

export type TagGames = { skins: boolean; closest: boolean; snake: boolean; nassau: boolean };

export type TagInput = {
  isCup: boolean;
  holes: Hole[];
  players: GamePlayer[];
  scores: BoardScore[];
  /** null when Beer Putt is off. */
  beerPutts: Array<{ putterId: string; holeNumber: number; callerIds: string[] }> | null;
  /** Who is closest on each par 3 (null when Closest to the Pin is off). */
  closest: Array<{ hole: number; playerId: string | null }> | null;
  games: TagGames;
  /** Results passes everyone carrying Fiona (a shared Fiona); otherwise the board's Fiona spot. */
  fionaIds?: string[];
};

/** The most of something, and everyone tied on it. Nobody until someone has at least one. */
function most(counts: Map<string, number>): string[] {
  const top = Math.max(0, ...counts.values());
  return top === 0 ? [] : [...counts].filter(([, n]) => n === top).map(([id]) => id);
}

export function rowTags(board: Board, input: TagInput): Map<string, RowTag[]> {
  const tags = new Map<string, RowTag[]>(board.rows.map((r) => [r.player.id, []]));
  const give = (ids: Iterable<string>, tag: RowTag) => {
    for (const id of ids) tags.get(id)?.push(tag);
  };
  const scores = input.scores.map((s) => ({ ...s, putts: s.putts ?? null }));

  if (input.isCup) {
    give(board.rows.filter((r) => r.thru > 0 && (r.position === "1" || r.position === "T1")).map((r) => r.player.id), "cup");
    give(input.fionaIds ?? (board.fionaId ? [board.fionaId] : []), "fiona");
  }
  if (input.beerPutts) {
    const bank = beerBank(resolveBeerPutts(input.beerPutts, scores), input.players.map((p) => p.id));
    give(barTabIds(bank.balances), "barTab");
  }
  if (input.games.skins) give(most(skins(input.holes, input.players, scores).totals), "skins");
  if (input.games.closest && input.closest) {
    const par3 = new Set(input.holes.filter((h) => h.par === 3).map((h) => h.number));
    const won = new Map<string, number>();
    for (const c of input.closest) {
      if (c.playerId && par3.has(c.hole)) won.set(c.playerId, (won.get(c.playerId) ?? 0) + 1);
    }
    give(most(won), "sniper");
  }
  if (input.games.snake) {
    const holder = snake(scores, input.holes.map((h) => h.number));
    if (holder) give([holder.holderId], "snake");
  }
  if (input.games.nassau) {
    for (const m of nassau(input.holes, input.players, scores)) {
      if (m.total !== 0) give((m.total > 0 ? m.teamA : m.teamB).map((p) => p.id), "hustler");
    }
  }
  return tags;
}

// The leaderboard: net to par for every player, from the scores saved so far.
// Pure functions, so they are easy to test (tests/standings.test.ts).

import { countback, netOnHole, type Hole } from "./scoring";

export type BoardPlayer = { id: string; name: string; courseHcp: number; foursome: number };
export type BoardScore = { playerId: string; holeNumber: number; gross: number; putts?: number | null; updatedAt?: string };

export type Standing = {
  player: BoardPlayer;
  /** How many holes have a score. */
  thru: number;
  /** Every hole of the round (18, or 9) has a score. */
  finished: boolean;
  gross: number;
  net: number;
  netToPar: number;
  /** Net score on each hole played, in card order (null = not scored yet). */
  netByHole: Array<number | null>;
  /** "1", "T2", ... or "–" for someone who hasn't started. */
  position: string;
};

export type Board = {
  rows: Standing[];
  /** The leader, once anyone has a score. */
  leaderId: string | null;
  /** Fiona Cup only: whoever has the highest net, once two or more players have scores. */
  fionaId: string | null;
};

function compare(a: Omit<Standing, "position">, b: Omit<Standing, "position">): number {
  if (a.thru === 0 || b.thru === 0) return (a.thru === 0 ? 1 : 0) - (b.thru === 0 ? 1 : 0);
  const byScore = a.netToPar - b.netToPar;
  if (byScore !== 0) return byScore;
  // Ties at the end of the round go to the countback (back 9, last 6, last 3, last hole).
  if (a.finished && b.finished) return countback(a.netByHole as number[], b.netByHole as number[]);
  return 0;
}

/** `holes` are the holes the round plays (all 18, or a nine); scores on other holes don't count. */
export function buildBoard(holes: Hole[], players: BoardPlayer[], scores: BoardScore[], isCup: boolean): Board {
  const byHole = new Map(holes.map((h) => [h.number, h]));
  const card = holes.map((h) => h.number).sort((a, b) => a - b);
  const slot = new Map(card.map((n, i) => [n, i]));
  const unsorted = players.map((player) => {
    const mine = scores.filter((s) => s.playerId === player.id && byHole.has(s.holeNumber));
    const netByHole: Array<number | null> = card.map(() => null);
    let gross = 0;
    let net = 0;
    let par = 0;
    for (const s of mine) {
      const hole = byHole.get(s.holeNumber)!;
      const n = netOnHole(s.gross, hole, player.courseHcp);
      netByHole[slot.get(s.holeNumber)!] = n;
      gross += s.gross;
      net += n;
      par += hole.par;
    }
    const thru = mine.length;
    return { player, thru, finished: thru > 0 && thru === holes.length, gross, net, netToPar: net - par, netByHole };
  });

  const sorted = unsorted.sort((a, b) => compare(a, b) || a.player.name.localeCompare(b.player.name));
  const rows: Standing[] = sorted.map((r, i) => {
    if (r.thru === 0) return { ...r, position: "–" };
    const first = sorted.findIndex((o) => o.thru > 0 && compare(o, r) === 0);
    const tied = sorted.some((o, j) => j !== i && o.thru > 0 && compare(o, r) === 0);
    return { ...r, position: `${tied ? "T" : ""}${first + 1}` };
  });

  const started = rows.filter((r) => r.thru > 0);
  return {
    rows,
    leaderId: started[0]?.player.id ?? null,
    fionaId: isCup && started.length >= 2 ? started[started.length - 1].player.id : null,
  };
}

/** "Foursome 1 thru 7 · Foursome 2 thru 6": how far each group has got. */
export function groupProgress(rows: Standing[]): string {
  const groups = new Map<number, number>();
  const done = new Map<number, boolean>();
  for (const r of rows) {
    groups.set(r.player.foursome, Math.max(groups.get(r.player.foursome) ?? 0, r.thru));
    if (r.finished) done.set(r.player.foursome, true);
  }
  return [...groups]
    .sort(([a], [b]) => a - b)
    .map(([f, thru]) => `Foursome ${f} ${thru === 0 ? "not started" : done.get(f) ? "finished" : `thru ${thru}`}`)
    .join(" · ");
}

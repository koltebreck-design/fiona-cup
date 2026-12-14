// The leaderboard: net to par for every player, from the scores saved so far.
// Pure functions, so they are easy to test (tests/standings.test.ts).

import { countback, netOnHole, type Hole } from "./scoring";

export type BoardPlayer = { id: string; name: string; courseHcp: number; foursome: number };
export type BoardScore = { playerId: string; holeNumber: number; gross: number; putts?: number | null; updatedAt?: string };

export type Standing = {
  player: BoardPlayer;
  /** How many holes have a score. */
  thru: number;
  gross: number;
  net: number;
  netToPar: number;
  /** Net score on holes 1-18, in order (null = not scored yet). */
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
  // Ties at the end of the round go to the back 9, last 6, last 3, then the 18th.
  if (a.thru === 18 && b.thru === 18) return countback(a.netByHole as number[], b.netByHole as number[]);
  return 0;
}

export function buildBoard(holes: Hole[], players: BoardPlayer[], scores: BoardScore[], isCup: boolean): Board {
  const byHole = new Map(holes.map((h) => [h.number, h]));
  const unsorted = players.map((player) => {
    const mine = scores.filter((s) => s.playerId === player.id && byHole.has(s.holeNumber));
    const netByHole: Array<number | null> = Array.from({ length: 18 }, () => null);
    let gross = 0;
    let net = 0;
    let par = 0;
    for (const s of mine) {
      const hole = byHole.get(s.holeNumber)!;
      const n = netOnHole(s.gross, hole, player.courseHcp);
      netByHole[s.holeNumber - 1] = n;
      gross += s.gross;
      net += n;
      par += hole.par;
    }
    return { player, thru: mine.length, gross, net, netToPar: net - par, netByHole };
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
  for (const r of rows) groups.set(r.player.foursome, Math.max(groups.get(r.player.foursome) ?? 0, r.thru));
  return [...groups]
    .sort(([a], [b]) => a - b)
    .map(([f, thru]) => `Foursome ${f} ${thru === 0 ? "not started" : thru === 18 ? "finished" : `thru ${thru}`}`)
    .join(" · ");
}

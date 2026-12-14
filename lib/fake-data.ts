// SAMPLE DATA for Stage 1. Every name, score and number here is made up so the
// screens have something to show. Stage 2 replaces this with the real database.

import {
  type Hole,
  countback,
  courseHandicap,
  manualCourseHandicap,
  netOnHole,
  strokesOnHole,
} from "./scoring";

export const EVENT = {
  year: 2026,
  date: "Sunday, December 27",
  joinCode: "2712",
  teeTime: "9:10 AM",
};

export const COURSE = {
  name: "Sample Golf Club",
  tees: "White",
  rating: 70.4,
  slope: 125,
  par: 72,
};

const PARS = [4, 5, 3, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5, 4];
const STROKE_INDEX = [7, 3, 15, 1, 11, 17, 5, 13, 9, 10, 16, 4, 8, 2, 18, 12, 6, 14];

export const HOLES: Hole[] = PARS.map((par, i) => ({
  number: i + 1,
  par,
  strokeIndex: STROKE_INDEX[i],
}));

export type Player = {
  id: string;
  name: string;
  foursome: 1 | 2;
  /** Handicap Index, or null for players with a manual course handicap. */
  index: number | null;
  courseHcp: number;
  manual: boolean;
};

const ROSTER: Array<{
  id: string;
  name: string;
  foursome: 1 | 2;
  index: number | null;
  avgOverPar?: number;
}> = [
  { id: "alex", name: "Alex", foursome: 1, index: 4.2 },
  { id: "blake", name: "Blake", foursome: 1, index: 12.5 },
  { id: "casey", name: "Casey", foursome: 1, index: 18.7 },
  { id: "drew", name: "Drew", foursome: 1, index: null, avgOverPar: 31 },
  { id: "emery", name: "Emery", foursome: 2, index: 9.8 },
  { id: "finn", name: "Finn", foursome: 2, index: 15.1 },
  { id: "gray", name: "Gray", foursome: 2, index: 22.3 },
  { id: "harper", name: "Harper", foursome: 2, index: 26.0 },
];

export const PLAYERS: Player[] = ROSTER.map((p) => ({
  id: p.id,
  name: p.name,
  foursome: p.foursome,
  index: p.index,
  manual: p.index === null,
  courseHcp:
    p.index === null
      ? manualCourseHandicap(p.avgOverPar ?? 0)
      : courseHandicap(p.index, COURSE.slope, COURSE.rating, COURSE.par),
}));

export const ADMIN_ID = "alex";

export function playerById(id: string): Player {
  const p = PLAYERS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown player ${id}`);
  return p;
}

// Small seeded random generator so the sample scores are the same on every load.
function seeded(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const NOISE = [-1, 0, 0, 0, 1, 1, 2];

/** Gross scores and putts for all 18 holes, per player. */
export const ROUND: Record<string, { gross: number[]; putts: number[] }> = {};
PLAYERS.forEach((p, i) => {
  const rand = seeded(1227 + i * 97);
  const gross: number[] = [];
  const putts: number[] = [];
  HOLES.forEach((h) => {
    const strokes = strokesOnHole(p.courseHcp, h.strokeIndex);
    const g = Math.max(2, h.par + strokes + NOISE[Math.floor(rand() * NOISE.length)]);
    gross.push(g);
    const r = rand();
    putts.push(Math.min(g - 1, r < 0.15 ? 1 : r < 0.8 ? 2 : 3));
  });
  ROUND[p.id] = { gross, putts };
});

/** How far each foursome has played in the "live" sample. */
export const LIVE_THRU: Record<1 | 2, number> = { 1: 12, 2: 11 };

export type Standing = {
  player: Player;
  thru: number;
  gross: number;
  net: number;
  netToPar: number;
  netByHole: number[];
};

/** Leaderboard rows, best (lowest net to par) first. */
export function standings(final: boolean): Standing[] {
  const rows = PLAYERS.map((player) => {
    const thru = final ? 18 : LIVE_THRU[player.foursome];
    const { gross } = ROUND[player.id];
    const netByHole = HOLES.slice(0, thru).map((h, i) =>
      netOnHole(gross[i], h, player.courseHcp),
    );
    const net = netByHole.reduce((s, x) => s + x, 0);
    const parThru = HOLES.slice(0, thru).reduce((s, h) => s + h.par, 0);
    return {
      player,
      thru,
      gross: gross.slice(0, thru).reduce((s, x) => s + x, 0),
      net,
      netToPar: net - parThru,
      netByHole,
    };
  });
  return rows.sort(
    (a, b) =>
      a.netToPar - b.netToPar ||
      (final ? countback(a.netByHole, b.netByHole) : 0) ||
      a.player.name.localeCompare(b.player.name),
  );
}

/** The Fiona spot: whoever has the highest net score (last row). */
export function fionaId(rows: Standing[]): string {
  return rows[rows.length - 1].player.id;
}

// ---------- Side games ----------

export type SkinResult = {
  hole: number;
  winner: Player | null;
  /** Skins this hole is worth (1 plus any carried over). */
  value: number;
};

/** Skins: lowest unique net score on a hole wins it; ties carry over. */
export function skins(thru: number): SkinResult[] {
  const out: SkinResult[] = [];
  let carry = 0;
  for (let i = 0; i < thru; i++) {
    const hole = HOLES[i];
    const nets = PLAYERS.map((p) => ({
      p,
      net: netOnHole(ROUND[p.id].gross[i], hole, p.courseHcp),
    }));
    const low = Math.min(...nets.map((n) => n.net));
    const atLow = nets.filter((n) => n.net === low);
    const value = 1 + carry;
    if (atLow.length === 1) {
      out.push({ hole: hole.number, winner: atLow[0].p, value });
      carry = 0;
    } else {
      out.push({ hole: hole.number, winner: null, value });
      carry = value;
    }
  }
  return out;
}

export const CLOSEST_TO_PIN: Array<{ hole: number; winner: Player | null; distance: string }> = [
  { hole: 3, winner: playerById("emery"), distance: "8 ft 4 in" },
  { hole: 6, winner: playerById("blake"), distance: "14 ft 1 in" },
  { hole: 11, winner: playerById("alex"), distance: "3 ft 9 in" },
  { hole: 15, winner: null, distance: "" },
];

/** Snake: the last player to three-putt holds it. Holes are ordered by when they were played. */
export function snake(final: boolean): { holder: Player; hole: number } | null {
  let last: { holder: Player; hole: number; order: number } | null = null;
  for (const p of PLAYERS) {
    const thru = final ? 18 : LIVE_THRU[p.foursome];
    ROUND[p.id].putts.slice(0, thru).forEach((putts, i) => {
      // Foursome 1 tees off first, so on the same hole foursome 2 three-putts later.
      const order = i * 2 + (p.foursome === 2 ? 1 : 0);
      if (putts >= 3 && (!last || order >= last.order)) {
        last = { holder: p, hole: i + 1, order };
      }
    });
  }
  return last;
}

export type NassauMatch = {
  foursome: 1 | 2;
  teamA: [Player, Player];
  teamB: [Player, Player];
  /** Holes up for team A (negative = team B up), per nine and overall. */
  front: number;
  back: number;
  total: number;
  thru: number;
};

/** 2-man best ball Nassau inside each foursome: front 9, back 9 and overall. */
export function nassau(final: boolean): NassauMatch[] {
  return ([1, 2] as const).map((f) => {
    const four = PLAYERS.filter((p) => p.foursome === f);
    const teamA: [Player, Player] = [four[0], four[3]];
    const teamB: [Player, Player] = [four[1], four[2]];
    const thru = final ? 18 : LIVE_THRU[f];
    const best = (team: Player[], i: number) =>
      Math.min(...team.map((p) => netOnHole(ROUND[p.id].gross[i], HOLES[i], p.courseHcp)));
    let front = 0;
    let back = 0;
    for (let i = 0; i < thru; i++) {
      const a = best(teamA, i);
      const b = best(teamB, i);
      const result = a < b ? 1 : a > b ? -1 : 0;
      if (i < 9) front += result;
      else back += result;
    }
    return { foursome: f, teamA, teamB, front, back, total: front + back, thru };
  });
}

// ---------- Beer Putt ----------

export type BeerPutt = {
  hole: number;
  putter: Player;
  callers: Player[];
  made: boolean;
};

export const BEER_PUTTS: BeerPutt[] = [
  { hole: 2, putter: playerById("blake"), callers: [playerById("alex"), playerById("drew")], made: false },
  { hole: 4, putter: playerById("gray"), callers: [playerById("emery")], made: true },
  { hole: 7, putter: playerById("alex"), callers: [playerById("casey")], made: true },
  { hole: 9, putter: playerById("harper"), callers: [playerById("finn"), playerById("gray"), playerById("emery")], made: false },
  { hole: 11, putter: playerById("drew"), callers: [playerById("blake")], made: false },
];

export type BeerBalance = { player: Player; won: number; owed: number; net: number };
export type BeerDebt = { from: Player; to: Player; beers: number };

/**
 * Beer Bank. If the putt is made, each caller owes the putter 1 beer.
 * If it is missed, the putter owes each caller 1 beer. Never touches golf scores.
 */
export function beerBank(putts: BeerPutt[]): { balances: BeerBalance[]; settleUp: BeerDebt[] } {
  // pair[a][b] = beers a owes b
  const pair = new Map<string, number>();
  const add = (from: Player, to: Player) => {
    const key = `${from.id}>${to.id}`;
    pair.set(key, (pair.get(key) ?? 0) + 1);
  };
  for (const bp of putts) {
    for (const caller of bp.callers) {
      if (bp.made) add(caller, bp.putter);
      else add(bp.putter, caller);
    }
  }
  const won = new Map<string, number>();
  const owed = new Map<string, number>();
  for (const [key, n] of pair) {
    const [from, to] = key.split(">");
    owed.set(from, (owed.get(from) ?? 0) + n);
    won.set(to, (won.get(to) ?? 0) + n);
  }
  const balances = PLAYERS.map((player) => {
    const w = won.get(player.id) ?? 0;
    const o = owed.get(player.id) ?? 0;
    return { player, won: w, owed: o, net: w - o };
  }).sort((a, b) => b.net - a.net || a.player.name.localeCompare(b.player.name));

  // Settle up per pair: net out what two players owe each other.
  const settleUp: BeerDebt[] = [];
  for (let i = 0; i < PLAYERS.length; i++) {
    for (let j = i + 1; j < PLAYERS.length; j++) {
      const a = PLAYERS[i];
      const b = PLAYERS[j];
      const diff = (pair.get(`${a.id}>${b.id}`) ?? 0) - (pair.get(`${b.id}>${a.id}`) ?? 0);
      if (diff > 0) settleUp.push({ from: a, to: b, beers: diff });
      if (diff < 0) settleUp.push({ from: b, to: a, beers: -diff });
    }
  }
  return { balances, settleUp };
}

// ---------- Side game switches (Setup) ----------

export const SIDE_GAMES = [
  { id: "skins", name: "Skins", detail: "Lowest unique net score wins the hole. Ties carry over.", on: true },
  { id: "ctp", name: "Closest to the Pin", detail: "On every par 3.", on: true },
  { id: "snake", name: "Snake", detail: "Last player to three-putt holds it.", on: true },
  { id: "nassau", name: "Best Ball Nassau", detail: "2-man teams inside each foursome.", on: false },
  { id: "beer", name: "Beer Putt", detail: "Call it before the first putt. Hole out in 2 or fewer.", on: true },
] as const;

// ---------- Hall of Shame ----------

export const HALL_OF_SHAME: Array<{ year: number; name: string; netToPar: number; note: string }> = [
  { year: 2025, name: "Casey", netToPar: 19, note: "Four balls in the pond on 14" },
  { year: 2024, name: "Finn", netToPar: 16, note: "Snake from hole 3 to 18" },
  { year: 2023, name: "Drew", netToPar: 22, note: "Lost a putter, found a beer" },
  { year: 2022, name: "Casey", netToPar: 14, note: "Carried it two years running" },
  { year: 2021, name: "Harper", netToPar: 18, note: "First year, first Fiona" },
];

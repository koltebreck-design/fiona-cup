// Beer Bank for the Beer Putt side game. Never touches golf scores.
// If the putt is made, each caller owes the putter 1 beer.
// If it is missed, the putter owes each caller 1 beer.
// Pure functions, tested in tests/beer-bank.test.ts.

export type BeerPuttCall = { putterId: string; callerIds: string[]; made: boolean };

/** Made or missed comes from the scorecard: holed out in 2 putts or fewer is made. */
export const MAX_PUTTS_TO_MAKE = 2;

export function madeFromPutts(putts: number | null | undefined): boolean | null {
  return putts === null || putts === undefined ? null : putts <= MAX_PUTTS_TO_MAKE;
}

/**
 * Works out every Beer Putt from the putter's putts on that hole. A Beer Putt whose
 * hole isn't scored yet has made = null ("waiting for putts") and doesn't count yet.
 */
export function resolveBeerPutts<T extends { putterId: string; holeNumber: number; callerIds: string[] }>(
  putts: T[],
  scores: Array<{ playerId: string; holeNumber: number; putts?: number | null }>,
): Array<T & { made: boolean | null }> {
  const puttsOn = new Map(scores.map((s) => [`${s.playerId}:${s.holeNumber}`, s.putts]));
  return putts.map((b) => ({ ...b, made: madeFromPutts(puttsOn.get(`${b.putterId}:${b.holeNumber}`)) }));
}
export type BeerBalance = { playerId: string; won: number; owed: number; net: number };
export type BeerDebt = { fromId: string; toId: string; beers: number };

export function beerBank(putts: Array<Omit<BeerPuttCall, "made"> & { made: boolean | null }>, playerIds: string[]): { balances: BeerBalance[]; settleUp: BeerDebt[] } {
  // pair "a>b" = beers a owes b
  const pair = new Map<string, number>();
  const add = (from: string, to: string) => pair.set(`${from}>${to}`, (pair.get(`${from}>${to}`) ?? 0) + 1);
  for (const bp of putts) {
    if (bp.made === null) continue; // waiting for putts
    for (const caller of bp.callerIds) {
      if (caller === bp.putterId) continue;
      if (bp.made) add(caller, bp.putterId);
      else add(bp.putterId, caller);
    }
  }

  const won = new Map<string, number>();
  const owed = new Map<string, number>();
  for (const [key, n] of pair) {
    const [from, to] = key.split(">");
    owed.set(from, (owed.get(from) ?? 0) + n);
    won.set(to, (won.get(to) ?? 0) + n);
  }
  const balances = playerIds.map((playerId) => {
    const w = won.get(playerId) ?? 0;
    const o = owed.get(playerId) ?? 0;
    return { playerId, won: w, owed: o, net: w - o };
  });

  // Settle up per pair: net out what two players owe each other.
  const settleUp: BeerDebt[] = [];
  for (let i = 0; i < playerIds.length; i++) {
    for (let j = i + 1; j < playerIds.length; j++) {
      const a = playerIds[i];
      const b = playerIds[j];
      const diff = (pair.get(`${a}>${b}`) ?? 0) - (pair.get(`${b}>${a}`) ?? 0);
      if (diff > 0) settleUp.push({ fromId: a, toId: b, beers: diff });
      if (diff < 0) settleUp.push({ fromId: b, toId: a, beers: -diff });
    }
  }
  return { balances, settleUp };
}

/**
 * Who is running the biggest bar tab: the player (or players, when tied) who owes the
 * most beers after what they've won is taken off. Nobody, until someone is behind.
 */
export function barTabIds(balances: BeerBalance[]): string[] {
  const worst = Math.min(0, ...balances.map((b) => b.net));
  if (worst === 0) return [];
  return balances.filter((b) => b.net === worst).map((b) => b.playerId);
}

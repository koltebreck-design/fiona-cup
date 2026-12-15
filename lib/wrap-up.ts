// The end-of-round wrap-up: a short story of slides (winner, Fiona or last place, each
// side game, the birdie machine and the Feed's favorite moment). Pure functions, tested in
// tests/wrap-up.test.ts. The slides are plain data; app/results/wrap-up.tsx plays them.

import { beerBank, resolveBeerPutts } from "./beer-bank";
import type { BeerPuttRow } from "./data/beer-putts";
import { moments } from "./moments";
import type { ReactionRow } from "./reactions";
import { fionaCarriers, winners } from "./results";
import { formatToPar } from "./scoring";
import { rowTags, type RowTag, type TagInput } from "./side-game-tags";
import { matchStatus, nassau, skins, snake } from "./side-games";
import { buildBoard, type Standing } from "./standings";

export type Slide = {
  id: string;
  /** Small spaced capitals over the title: "Winner", "Carries Fiona home"... */
  kicker: string;
  title: string;
  detail: string;
  /** A leaderboard tag to show with the slide (its color and icon). */
  tag?: RowTag;
  /** The Fiona slide gets the Fiona glow. */
  glow?: boolean;
};

export type WrapUpInput = Omit<TagInput, "beerPutts" | "fionaIds"> & {
  /** null when Beer Putt is off. */
  beerPutts: BeerPuttRow[] | null;
  roundTitle: string;
  /** "Sun, Dec 27 · Langdon Farms" */
  when: string;
  reactions: ReactionRow[];
};

const names = (rows: Array<{ player: { name: string } }>) => and(rows.map((r) => r.player.name));
function and(list: string[]): string {
  return list.length <= 1 ? list.join("") : `${list.slice(0, -1).join(", ")} & ${list[list.length - 1]}`;
}
const net = (r: Standing) => `${formatToPar(r.netToPar)} net · gross ${r.gross}`;

export function wrapUp(input: WrapUpInput): Slide[] {
  const board = buildBoard(input.holes, input.players, input.scores, input.isCup);
  const started = board.rows.filter((r) => r.thru > 0);
  const top = winners(board);
  const fiona = fionaCarriers(board, input.isCup);
  const tags = rowTags(board, { ...input, fionaIds: fiona.map((r) => r.player.id) });
  const name = new Map(input.players.map((p) => [p.id, p.name]));
  const holding = (tag: RowTag) => [...tags].filter(([, t]) => t.includes(tag)).map(([id]) => id);
  const scores = input.scores.map((s) => ({ ...s, putts: s.putts ?? null }));
  const slides: Slide[] = [{ id: "intro", kicker: "That's a wrap", title: input.roundTitle, detail: input.when }];

  if (top.length) {
    slides.push({
      id: "winner",
      kicker: top.length > 1 ? "Winners" : input.isCup ? "Wins the Cup" : "Winner",
      title: names(top),
      detail: top.length > 1 ? `Tied at ${formatToPar(top[0].netToPar)} net, even after countback` : net(top[0]),
      tag: input.isCup ? "cup" : undefined,
    });
  }
  if (fiona.length) {
    slides.push({
      id: "fiona",
      kicker: "Carries Fiona home",
      title: names(fiona),
      detail: `${net(fiona[0])}. She's yours for a year.`,
      tag: "fiona",
      glow: true,
    });
  } else if (started.length >= 2) {
    const lastPos = started[started.length - 1].position;
    const last = started.filter((r) => r.position === lastPos);
    slides.push({ id: "last", kicker: "Bringing up the rear", title: names(last), detail: `${net(last[0])}. First round's on you.` });
  }

  if (input.games.skins) {
    const r = skins(input.holes, input.players, scores);
    const ids = holding("skins");
    if (ids.length) {
      const others = [...r.totals].sort((a, b) => b[1] - a[1]).filter(([id]) => !ids.includes(id)).map(([id, n]) => `${name.get(id)} ${n}`);
      slides.push({
        id: "skins",
        kicker: "Skin dealer",
        title: and(ids.map((id) => name.get(id)!)),
        detail: `${r.totals.get(ids[0])} skins${others.length ? ` · ${others.join(" · ")}` : ""}`,
        tag: "skins",
      });
    }
  }
  if (input.games.closest) {
    const ids = holding("sniper");
    if (ids.length) {
      const won = (input.closest ?? []).filter((c) => c.playerId && ids.includes(c.playerId)).map((c) => `#${c.hole}`);
      slides.push({ id: "sniper", kicker: "Sniper", title: and(ids.map((id) => name.get(id)!)), detail: `Closest to the pin on ${and(won)}`, tag: "sniper" });
    }
  }
  if (input.games.snake) {
    const s = snake(scores);
    if (s) slides.push({ id: "snake", kicker: "Snakebit", title: name.get(s.holderId) ?? "?", detail: `Last to three-putt, on hole ${s.hole}`, tag: "snake" });
  }
  if (input.games.nassau) {
    const won = nassau(input.holes, input.players, scores).filter((m) => m.total !== 0);
    if (won.length) {
      slides.push({
        id: "nassau",
        kicker: "Hustlers",
        title: and(won.map((m) => and((m.total > 0 ? m.teamA : m.teamB).map((p) => p.name)))),
        detail: won.map((m) => `Foursome ${m.foursome}: ${matchStatus(m.total, m.teamA, m.teamB)} overall`).join(" · "),
        tag: "hustler",
      });
    }
  }
  if (input.beerPutts) {
    const ids = holding("barTab");
    if (ids.length) {
      const bank = beerBank(resolveBeerPutts(input.beerPutts, scores), input.players.map((p) => p.id));
      const owed = bank.balances.find((b) => b.playerId === ids[0])?.owed ?? 0;
      slides.push({
        id: "beer",
        kicker: "Bar tab",
        title: and(ids.map((id) => name.get(id)!)),
        detail: `Owes ${owed} beer${owed === 1 ? "" : "s"}. Settle up at the bar.`,
        tag: "barTab",
      });
    }
  }

  // Most birdies or better.
  const byHole = new Map(input.holes.map((h) => [h.number, h.par]));
  const birdies = new Map<string, number>();
  for (const s of scores) {
    const par = byHole.get(s.holeNumber);
    if (par !== undefined && name.has(s.playerId) && s.gross < par) birdies.set(s.playerId, (birdies.get(s.playerId) ?? 0) + 1);
  }
  const most = Math.max(0, ...birdies.values());
  if (most > 0) {
    const ids = [...birdies].filter(([, n]) => n === most).map(([id]) => id);
    slides.push({
      id: "birdies",
      kicker: "Birdie machine",
      title: and(ids.map((id) => name.get(id)!)),
      detail: `${most} birdie${most === 1 ? "" : "s"} or better${ids.length > 1 ? " each" : ""}`,
    });
  }

  // The Feed's favorite moment: the most reactions.
  const counts = new Map<string, number>();
  for (const r of input.reactions) counts.set(r.momentKey, (counts.get(r.momentKey) ?? 0) + 1);
  const feed = moments({ holes: input.holes, players: input.players, scores, skinsOn: input.games.skins, beerPutts: input.beerPutts });
  const best = feed.map((m) => ({ m, n: counts.get(m.key) ?? 0 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0];
  if (best) slides.push({ id: "moment", kicker: "Moment of the day", title: best.m.text, detail: `${best.n} reaction${best.n === 1 ? "" : "s"} on the Feed` });

  slides.push({ id: "outro", kicker: "See you next time", title: "Full results below", detail: "Every score, every side game, every beer owed." });
  return slides;
}

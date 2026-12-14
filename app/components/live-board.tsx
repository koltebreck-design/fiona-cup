"use client";

import Link from "next/link";
import { barTabIds, beerBank, resolveBeerPutts } from "@/lib/beer-bank";
import type { BeerPuttRow } from "@/lib/data/beer-putts";
import { buildBoard, groupProgress, type BoardPlayer, type BoardScore } from "@/lib/standings";
import type { Hole } from "@/lib/scoring";
import { StandingRow } from "./standing-row";
import { Tag } from "./ui/tag";
import { useLiveScores, type LiveState } from "./use-live-scores";

export type LiveBoardProps = {
  eventId: string;
  isCup: boolean;
  holes: Hole[];
  players: BoardPlayer[];
  scores: BoardScore[];
  /** null when the Beer Putt side game is switched off. */
  beerPutts: BeerPuttRow[] | null;
};

/** Everyone currently running the biggest Beer Putt tab (none when Beer Putt is off). */
function barTab(beerPutts: BeerPuttRow[] | null, scores: BoardScore[], players: BoardPlayer[]): Set<string> {
  if (!beerPutts) return new Set();
  return new Set(barTabIds(beerBank(resolveBeerPutts(beerPutts, scores), players.map((p) => p.id)).balances));
}

/** Live / reconnecting badge: a dot shape plus a word, never color alone. */
export function LiveBadge({ state }: { state: LiveState }) {
  if (state === "live") return <Tag tone="go">● Live</Tag>;
  if (state === "connecting") return <Tag tone="neutral">○ Connecting</Tag>;
  return <Tag tone="amber">○ Checking every 30s</Tag>;
}

/** The full leaderboard, updating as scores are saved. */
export function LiveBoard(props: LiveBoardProps) {
  const { scores, beerPutts, state } = useLiveScores(props.eventId, props.scores, props.beerPutts);
  const board = buildBoard(props.holes, props.players, scores, props.isCup);
  const tab = barTab(beerPutts, scores, props.players);
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="caption text-ink-muted">Net to par · {groupProgress(board.rows)}</p>
        <LiveBadge state={state} />
      </div>
      {props.players.length === 0 ? (
        <p className="caption rounded-control border border-dashed border-line-strong px-4 py-3 text-ink-muted">
          No players in this round yet.
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {board.rows.map((r) => (
            <StandingRow
              key={r.player.id}
              row={r}
              position={r.position}
              isLeader={props.isCup && (r.position === "1" || r.position === "T1")}
              isFiona={r.player.id === board.fionaId}
              isBarTab={tab.has(r.player.id)}
            />
          ))}
        </ol>
      )}
    </>
  );
}

/** Home's "Right now" card: the leader and, in a Fiona Cup, whoever is in the Fiona spot. */
export function LiveSummary(props: LiveBoardProps) {
  const { scores, beerPutts, state } = useLiveScores(props.eventId, props.scores, props.beerPutts);
  const board = buildBoard(props.holes, props.players, scores, props.isCup);
  const tab = barTab(beerPutts, scores, props.players);
  const leader = board.rows.find((r) => r.player.id === board.leaderId);
  const fiona = board.rows.find((r) => r.player.id === board.fionaId);
  const second = !fiona ? board.rows.find((r) => r.thru > 0 && r.player.id !== board.leaderId) : undefined;
  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="heading">Right now</h2>
        <span className="flex items-center gap-2">
          <LiveBadge state={state} />
          <Link href="/leaderboard" className="flex min-h-tap items-center px-2 label text-accent-ink">
            Full board
          </Link>
        </span>
      </div>
      {!leader ? (
        <p className="caption text-ink-muted">No scores yet. The board fills in as each foursome saves a hole.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          <StandingRow row={leader} position={leader.position} isLeader={props.isCup} isFiona={false} isBarTab={tab.has(leader.player.id)} />
          {fiona && <StandingRow row={fiona} position={fiona.position} isLeader={false} isFiona isBarTab={tab.has(fiona.player.id)} />}
          {second && <StandingRow row={second} position={second.position} isLeader={false} isFiona={false} isBarTab={tab.has(second.player.id)} />}
        </ol>
      )}
    </>
  );
}

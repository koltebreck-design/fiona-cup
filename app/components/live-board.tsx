"use client";

import type { BeerPuttRow } from "@/lib/data/beer-putts";
import type { Hole } from "@/lib/scoring";
import { rowTags, type TagGames } from "@/lib/side-game-tags";
import type { GamePlayer } from "@/lib/side-games";
import { buildBoard, groupProgress, type BoardScore } from "@/lib/standings";
import { scorecard } from "@/lib/scorecard";
import { Feed } from "./feed";
import type { ReactionRow } from "@/lib/reactions";
import { GroupCard, PlayerCard } from "./scorecard-views";
import { StandingRow } from "./standing-row";
import { Tabs } from "./ui/tabs";
import { Tag } from "./ui/tag";
import { useLiveScores, type ClosestMark, type LiveState } from "./use-live-scores";

export type LiveBoardProps = {
  eventId: string;
  isCup: boolean;
  holes: Hole[];
  players: GamePlayer[];
  scores: BoardScore[];
  /** null when the Beer Putt side game is switched off. */
  beerPutts: BeerPuttRow[] | null;
  /** null when Closest to the Pin is switched off. */
  closest: ClosestMark[] | null;
  games: TagGames;
};

/** The live board and everyone's tags, kept up to date. */
function useLiveBoard(props: LiveBoardProps) {
  const { scores, beerPutts, closest, state } = useLiveScores(props.eventId, props.scores, props.beerPutts, props.closest);
  const board = buildBoard(props.holes, props.players, scores, props.isCup);
  const tags = rowTags(board, { ...props, scores, beerPutts, closest });
  return { board, tags, state, scores, beerPutts };
}

/** Live / reconnecting badge: a dot shape plus a word, never color alone. */
export function LiveBadge({ state }: { state: LiveState }) {
  if (state === "live") return <Tag tone="go">● Live</Tag>;
  if (state === "connecting") return <Tag tone="neutral">○ Connecting</Tag>;
  return <Tag tone="amber">○ Checking every 30s</Tag>;
}

/**
 * The full leaderboard, updating as scores are saved.
 * Standings: tap a player to open their scorecard. Scorecard: everyone on one card.
 */
export function LiveBoard(props: LiveBoardProps & { feed: { reactions: ReactionRow[]; me: string | null } }) {
  const { board, tags, state, scores, beerPutts } = useLiveBoard(props);
  const cards = board.rows.map((r) => ({
    id: r.player.id,
    name: r.player.name,
    netToPar: r.netToPar,
    started: r.thru > 0,
    card: scorecard(props.holes, r.player.id, r.player.courseHcp, scores),
  }));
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
        <Tabs
          tabs={[
            {
              id: "standings",
              label: "Standings",
              content: (
                <div className="flex flex-col gap-2">
                  <p className="caption text-ink-muted">Tap a player to see their card.</p>
                  <ol className="flex flex-col gap-2">
                    {board.rows.map((r, i) => (
                      <StandingRow
                        key={r.player.id}
                        row={r}
                        position={r.position}
                        tags={tags.get(r.player.id) ?? []}
                        details={<PlayerCard card={cards[i].card} netToPar={r.netToPar} />}
                      />
                    ))}
                  </ol>
                </div>
              ),
            },
            { id: "card", label: "Scorecard", content: <GroupCard rows={cards} /> },
            {
              id: "feed",
              label: "Feed",
              content: (
                <Feed
                  eventId={props.eventId}
                  holes={props.holes}
                  players={props.players}
                  scores={scores.map((s) => ({ ...s, putts: s.putts ?? null }))}
                  beerPutts={beerPutts}
                  skinsOn={props.games.skins}
                  reactions={props.feed.reactions}
                  me={props.feed.me}
                />
              ),
            },
          ]}
        />
      )}
    </>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toggleReaction } from "@/app/leaderboard/actions";
import type { BeerPuttRow } from "@/lib/data/beer-putts";
import { moments, type Moment, type MomentKind } from "@/lib/moments";
import { reactionCounts, type ReactionId, type ReactionRow } from "@/lib/reactions";
import type { Hole } from "@/lib/scoring";
import type { GamePlayer, GameScore } from "@/lib/side-games";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { supabasePublicKey, supabaseUrl } from "@/lib/supabase/env";
import { Tag } from "./ui/tag";

export type FeedProps = {
  eventId: string;
  holes: Hole[];
  players: GamePlayer[];
  scores: GameScore[];
  beerPutts: BeerPuttRow[] | null;
  skinsOn: boolean;
  reactions: ReactionRow[];
  /** The player this phone joined as, or null (then the buttons explain how to join). */
  me: string | null;
};

const KIND: Record<MomentKind, { label: string; tone: "accent" | "neutral" | "skins" | "amber" }> = {
  ace: { label: "★ Ace", tone: "amber" },
  eagle: { label: "◎ Eagle", tone: "accent" },
  birdie: { label: "○ Birdie", tone: "accent" },
  blowup: { label: "✕ Blow-up", tone: "neutral" },
  skin: { label: "◆ Skin", tone: "skins" },
  beerMade: { label: "✓ Beer putt", tone: "amber" },
  beerMissed: { label: "✕ Beer putt", tone: "neutral" },
};

/** Reactions for the round, kept live: a tap on any phone shows up on every other one. */
function useReactions(eventId: string, initial: ReactionRow[]) {
  const [rows, setRows] = useState(initial);
  useEffect(() => {
    if (!supabaseUrl() || !supabasePublicKey()) return;
    const db = supabaseBrowser();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const reload = async () => {
      const { data, error } = await db.from("reactions").select("moment_key, player_id, emoji").eq("event_id", eventId);
      if (!error && data) setRows(data.map((r) => ({ momentKey: r.moment_key, playerId: r.player_id, emoji: r.emoji })));
    };
    const channel = db
      .channel(`reactions-${eventId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "reactions" }, () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(reload, 200);
      })
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      db.removeChannel(channel);
    };
  }, [eventId]);
  return [rows, setRows] as const;
}

/** The Feed of moments: birdies, blow-ups, skins and beer putts, newest first, with emoji reactions. */
export function Feed(props: FeedProps) {
  const [rows, setRows] = useReactions(props.eventId, props.reactions);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const names = useMemo(() => new Map(props.players.map((p) => [p.id, p.name])), [props.players]);
  const list = moments({ holes: props.holes, players: props.players, scores: props.scores, skinsOn: props.skinsOn, beerPutts: props.beerPutts });

  function react(m: Moment, emoji: ReactionId) {
    if (!props.me) return;
    const me = props.me;
    const has = rows.some((r) => r.momentKey === m.key && r.playerId === me && r.emoji === emoji);
    const before = rows;
    // Show it right away; put it back if the save fails.
    setRows(has ? rows.filter((r) => !(r.momentKey === m.key && r.playerId === me && r.emoji === emoji)) : [...rows, { momentKey: m.key, playerId: me, emoji }]);
    setError(null);
    start(async () => {
      const result = await toggleReaction({ eventId: props.eventId, momentKey: m.key, emoji });
      if (!result.ok) {
        setRows(before);
        setError(result.message);
      }
    });
  }

  if (list.length === 0) {
    return (
      <p className="caption rounded-control border border-dashed border-line-strong px-4 py-3 text-ink-muted">
        Nothing yet. Birdies, blow-ups, skins and beer putts show up here as they happen.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="caption text-ink-muted">
        {props.me ? "Tap an emoji to react. Tap it again to take it back." : "Join the round to react. Everyone can watch."}
      </p>
      {error && <p className="caption text-danger" role="alert">✕ {error}</p>}
      <ol className="flex flex-col gap-3">
        {list.map((m) => (
          <li key={m.key} className="flex flex-col gap-3 rounded-card border border-line bg-surface-raised p-4">
            <div className="flex flex-col gap-1">
              <span className="flex items-center gap-2">
                <Tag tone={KIND[m.kind].tone}>{KIND[m.kind].label}</Tag>
                <span className="caption text-ink-muted">Hole {m.hole}</span>
              </span>
              <span className="heading">{m.text}</span>
              {m.detail && <span className="caption text-ink-muted">{m.detail}</span>}
            </div>
            <div className="grid grid-cols-5 gap-1" role="group" aria-label="Reactions">
              {reactionCounts(rows, m.key, props.me, names).map((r) => (
                <ReactionButton key={r.id} r={r} disabled={!props.me} onClick={() => react(m, r.id)} />
              ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ReactionButton({
  r,
  disabled,
  onClick,
}: {
  r: ReturnType<typeof reactionCounts>[number];
  disabled: boolean;
  onClick: () => void;
}) {
  // A little pop whenever the count changes (yours or anyone else's).
  const last = useRef(r.count);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (r.count !== last.current) {
      last.current = r.count;
      setBump((b) => b + 1);
    }
  }, [r.count]);
  return (
    <button
      type="button"
      aria-pressed={r.mine}
      disabled={disabled}
      onClick={onClick}
      title={r.who.length ? `${r.label}: ${r.who.join(", ")}` : r.label}
      className={`flex min-h-tap items-center justify-center gap-1 rounded-control border body ${
        r.mine ? "border-primary bg-surface-sunken font-bold" : "border-line"
      } disabled:opacity-50`}
    >
      <span key={bump} className={bump ? "inline-block animate-pop" : "inline-block"} aria-hidden>
        {r.emoji}
      </span>
      <span className="caption">{r.count > 0 ? r.count : ""}</span>
      <span className="sr-only">
        {r.label}, {r.count} {r.count === 1 ? "reaction" : "reactions"}
        {r.who.length ? `: ${r.who.join(", ")}` : ""}
      </span>
    </button>
  );
}

import type { BeerPuttRow } from "@/lib/data/beer-putts";
import { moments, type MomentKind } from "@/lib/moments";
import type { Hole } from "@/lib/scoring";
import type { GamePlayer, GameScore } from "@/lib/side-games";
import { Tag } from "./ui/tag";

export type FeedProps = {
  holes: Hole[];
  players: GamePlayer[];
  scores: GameScore[];
  beerPutts: BeerPuttRow[] | null;
  skinsOn: boolean;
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

/** The Feed of moments: birdies, blow-ups, skins and beer putts, newest first. One short row each: the tag, then what happened. */
export function Feed(props: FeedProps) {
  const list = moments({ holes: props.holes, players: props.players, scores: props.scores, skinsOn: props.skinsOn, beerPutts: props.beerPutts });

  if (list.length === 0) {
    return (
      <p className="caption rounded-control border border-dashed border-line-strong px-4 py-3 text-ink-muted">
        Nothing yet. Birdies, blow-ups, skins and beer putts show up here as they happen.
      </p>
    );
  }

  return (
    <ol className="flex flex-col gap-2">
      {list.map((m) => (
        <li key={m.key} className="flex min-h-tap items-center gap-3 rounded-control border border-line glass px-3 py-2">
          <Tag tone={KIND[m.kind].tone}>{KIND[m.kind].label}</Tag>
          {/* The sentence already names the hole. */}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="body font-display font-bold">{m.text}</span>
            {m.detail && <span className="caption text-ink-muted">{m.detail}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

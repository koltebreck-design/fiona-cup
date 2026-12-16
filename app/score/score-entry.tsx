"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button, ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { FormMessage } from "../components/ui/field";
import { ScoreMark } from "../components/ui/score-mark";
import { Stepper } from "../components/ui/stepper";
import { StrokeDots } from "../components/ui/stroke-dots";
import { Tag } from "../components/ui/tag";
import { adjustedGross, strokesOnHole } from "@/lib/scoring";
import { saveHole } from "./actions";
import { BeerPuttCard, ClosestCard, type BeerPuttEntry, type Closest } from "./side-game-cards";
import { TeeOrder, useTeeOrder } from "./tee-order";

/**
 * A hole the round plays. `strokeIndex` is the card's HCP (shown); `alloc` and `of` decide
 * where handicap strokes fall: the same on 18 holes, ranked among the nine on 9 (lib/round-holes.ts).
 */
type Hole = { number: number; par: number; strokeIndex: number; alloc: number; of: number; yards: number | null };
type GroupPlayer = { id: string; name: string; courseHcp: number };
type Entry = { gross: number; putts: number };
/** Scores already in the database: hole number → player id → score. */
export type Saved = Record<number, Record<string, { gross: number; putts: number | null }>>;
type Card18 = Record<number, Record<string, Entry>>;

const DEFAULT_PUTTS = 2;

function startingCard(holes: Hole[], players: GroupPlayer[], saved: Saved): Card18 {
  const card: Card18 = {};
  for (const h of holes) {
    card[h.number] = {};
    for (const p of players) {
      const s = saved[h.number]?.[p.id];
      // Not played yet: start at net par, the most likely score.
      card[h.number][p.id] = s
        ? { gross: s.gross, putts: s.putts ?? DEFAULT_PUTTS }
        : { gross: h.par + strokesOnHole(p.courseHcp, h.alloc, h.of), putts: DEFAULT_PUTTS };
    }
  }
  return card;
}

export function ScoreEntry({
  eventId,
  foursome,
  holes,
  players,
  saved: savedAtLoad,
  snakeOn,
  locked,
  names,
  closest: closestAtLoad,
  beerPutts: beerPuttsAtLoad,
  teeOrder: teeOrderAtLoad,
  courseName,
  tees,
}: {
  courseName: string;
  tees: string;
  /** This foursome's saved teeing order (player ids), or null before anyone spins. */
  teeOrder: string[] | null;
  /** Every player in the round, by id (Closest to the Pin can be someone in another group). */
  names: Record<string, string>;
  /** null when Closest to the Pin is off. Hole number → who is closest. */
  closest: Record<number, Closest> | null;
  /** null when Beer Putt is off. This foursome's Beer Putts. */
  beerPutts: BeerPuttEntry[] | null;
  eventId: string;
  foursome: number;
  /** The holes played, in play order (from the starting hole). */
  holes: Hole[];
  players: GroupPlayer[];
  saved: Saved;
  snakeOn: boolean;
  locked: boolean;
}) {
  const [saved, setSaved] = useState(savedAtLoad);
  const [card, setCard] = useState(() => startingCard(holes, players, savedAtLoad));
  const isSaved = (n: number) => players.every((p) => saved[n]?.[p.id]);
  const isChanged = (n: number) =>
    players.some((p) => {
      const s = saved[n]?.[p.id];
      const e = card[n][p.id];
      return !s || s.gross !== e.gross || (s.putts ?? DEFAULT_PUTTS) !== e.putts;
    });
  // Opens on the first hole not saved yet, in play order (the starting hole on a new card).
  const [current, setCurrent] = useState(() => holes.find((h) => !isSaved(h.number))?.number ?? holes.at(-1)!.number);
  const [problem, setProblem] = useState<string | null>(null);
  const [closest, setClosest] = useState(closestAtLoad);
  const [beerPutts, setBeerPutts] = useState(beerPuttsAtLoad);
  const [saving, startSave] = useTransition();
  const [teeOrder, setTeeOrder] = useTeeOrder(eventId, foursome, teeOrderAtLoad);
  // The player cards follow the teeing order once it's spun (anyone not in it goes last).
  const ordered = teeOrder
    ? [...players].sort((a, b) => rank(teeOrder, a.id) - rank(teeOrder, b.id))
    : players;

  const at = holes.findIndex((h) => h.number === current);
  const hole = holes[at];
  const prev = holes[at - 1];
  const next = holes[at + 1];
  const allSaved = holes.every((h) => isSaved(h.number) && !isChanged(h.number));
  const unsavedEdits = holes.some((h) => isSaved(h.number) && isChanged(h.number));

  // Warn before leaving the page with a changed score that isn't saved.
  useEffect(() => {
    if (!unsavedEdits) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsavedEdits]);

  function update(playerId: string, patch: Partial<Entry>) {
    setCard((c) => ({ ...c, [current]: { ...c[current], [playerId]: { ...c[current][playerId], ...patch } } }));
  }

  function goTo(n: number) {
    setCurrent(n);
    setProblem(null);
    window.scrollTo({ top: 0 });
  }

  function saveAndNext() {
    const entries = players.map((p) => ({ playerId: p.id, gross: card[current][p.id].gross, putts: card[current][p.id].putts }));
    setProblem(null);
    startSave(async () => {
      let result;
      try {
        result = await saveHole({ eventId, holeNumber: current, entries });
      } catch {
        result = { ok: false as const, message: "Not saved. Check your signal and tap Save again." };
      }
      if (!result.ok) {
        setProblem(result.message);
        return;
      }
      setSaved((s) => ({ ...s, [current]: Object.fromEntries(entries.map((e) => [e.playerId, { gross: e.gross, putts: e.putts }])) }));
      if (next) goTo(next.number);
    });
  }

  const status = isSaved(current) ? (isChanged(current) ? "changed" : "saved") : "new";

  return (
    <div className="flex flex-col gap-6">
      {/* Hole header: the hole, then its par, length and handicap (HCP) in big numbers. */}
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="label text-ink-muted">Foursome {foursome}</span>
          <h1 className="title whitespace-nowrap">Hole {hole.number}</h1>
        </div>
        <dl className="flex gap-4">
          {[
            { label: "Par", value: String(hole.par) },
            { label: "Yards", value: hole.yards ? String(hole.yards) : "–" },
            { label: "HCP", value: String(hole.strokeIndex) },
          ].map((s) => (
            <div key={s.label} className="flex flex-col items-end">
              <dt className="label text-ink-muted">{s.label}</dt>
              <dd className="score text-accent-ink">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="-mt-4 caption truncate text-ink-muted">
        {courseName} · <b className="text-ink">{tees} tees</b>
      </p>

      <HoleStrip holes={holes} current={current} isSaved={isSaved} isChanged={isChanged} onPick={goTo} />

      {/* The teeing order only matters on the first tee. */}
      {at === 0 && (
        <TeeOrder eventId={eventId} players={players.map((p) => ({ id: p.id, name: p.name }))} order={teeOrder} onOrder={setTeeOrder} locked={locked} />
      )}

      <p className="caption" aria-live="polite">
        {status === "saved" && <span className="text-go">✓ Saved</span>}
        {status === "changed" && <span className="text-amber-ink">● Changed, not saved yet</span>}
        {status === "new" && <span className="text-ink-muted">Not saved yet. Scores start at net par: adjust and save.</span>}
      </p>

      {/* One card per player */}
      <ul className="flex flex-col gap-3">
        {ordered.map((p) => {
          const e = card[current][p.id];
          const strokes = strokesOnHole(p.courseHcp, hole.alloc, hole.of);
          const counted = adjustedGross(e.gross, hole.par, strokes);
          return (
            // Short on purpose, so a whole foursome fits on the screen: the name and result on
            // top, then strokes and putts side by side.
            <Card as="li" key={p.id} className="flex flex-col gap-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="heading truncate">{p.name}</span>
                  <StrokeDots count={strokes} />
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <ScoreMark gross={e.gross} par={hole.par} size="sm" />
                  <span className="caption text-ink-muted">· Net {counted - strokes}</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <Stepper
                  size="compact"
                  word="strokes"
                  label={`${p.name} strokes`}
                  value={e.gross}
                  onChange={(gross) => update(p.id, { gross, putts: Math.min(e.putts, gross - 1) })}
                />
                <Stepper
                  size="compact"
                  word="putts"
                  min={0}
                  max={Math.max(0, e.gross - 1)}
                  label={`${p.name} putts`}
                  value={e.putts}
                  onChange={(putts) => update(p.id, { putts })}
                />
              </div>
              {(counted < e.gross || (snakeOn && e.putts >= 3)) && (
                <div className="flex flex-wrap items-center gap-2">
                  {snakeOn && e.putts >= 3 && <Tag tone="amber">3-putt · Snake</Tag>}
                  {counted < e.gross && <span className="caption text-ink-muted">Counts as {counted} for net double bogey</span>}
                </div>
              )}
            </Card>
          );
        })}
      </ul>

      {/* Side games on this hole */}
      {closest && hole.par === 3 && !locked && (
        <ClosestCard
          key={`ctp-${current}`}
          eventId={eventId}
          holeNumber={current}
          players={players}
          names={names}
          current={closest[current]}
          onSaved={(c) => setClosest((all) => ({ ...all, [current]: c }))}
        />
      )}
      {beerPutts && !locked && (
        <BeerPuttCard
          key={`beer-${current}`}
          eventId={eventId}
          holeNumber={current}
          players={players}
          names={names}
          putts={beerPutts.filter((b) => b.holeNumber === current)}
          puttsOnHole={Object.fromEntries(players.map((p) => [p.id, card[current][p.id].putts]))}
          onAdded={(b) => setBeerPutts((all) => [...(all ?? []), b])}
          onRemoved={(id) => setBeerPutts((all) => (all ?? []).filter((b) => b.id !== id))}
        />
      )}

      {problem && <FormMessage state={{ ok: false, message: problem }} />}

      {locked ? (
        <Card>
          <CardTitle>Round finished</CardTitle>
          <p className="caption text-ink-muted">Scores are locked. Ask the organizer if something needs fixing.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          <Button variant="secondary" className="px-2" aria-label="Previous hole" disabled={!prev || saving} onClick={() => prev && goTo(prev.number)}>
            ← {(prev ?? hole).number}
          </Button>
          <Button variant="primary" className="col-span-2 px-2" disabled={saving} onClick={saveAndNext}>
            {saving ? "Saving…" : next ? `Save · Hole ${next.number} →` : `Save hole ${current}`}
          </Button>
        </div>
      )}

      {allSaved && (
        <Card className="flex flex-col gap-3">
          <CardTitle>✓ All {holes.length} holes saved</CardTitle>
          <p className="caption text-ink-muted">Nice round. You can still fix any hole: tap it above, change it and save.</p>
          <ButtonLink href="/leaderboard">See the leaderboard</ButtonLink>
        </Card>
      )}
    </div>
  );
}

/** Where a player sits in the teeing order; players not in it go after everyone else. */
function rank(order: string[], id: string): number {
  const i = order.indexOf(id);
  return i === -1 ? order.length : i;
}

// Quick jump to any hole. Saved holes show a check, changed ones a dot, the current hole is outlined.
function HoleStrip({
  holes,
  current,
  isSaved,
  isChanged,
  onPick,
}: {
  holes: Hole[];
  current: number;
  isSaved: (n: number) => boolean;
  isChanged: (n: number) => boolean;
  onPick: (n: number) => void;
}) {
  const currentRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [current]);
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <ol className="flex gap-2">
        {holes.map((h) => {
          const isCurrent = h.number === current;
          const saved = isSaved(h.number);
          const changed = saved && isChanged(h.number);
          return (
            <li key={h.number}>
              <button
                type="button"
                ref={isCurrent ? currentRef : undefined}
                onClick={() => onPick(h.number)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Hole ${h.number}${changed ? ", changed, not saved" : saved ? ", saved" : ""}`}
                className={`flex h-tap w-tap flex-col items-center justify-center rounded-control border body font-bold ${
                  isCurrent ? "border-accent-line border-primary text-primary-ink" : "border-line text-ink"
                }`}
              >
                {h.number}
                <span className={`caption ${changed ? "text-amber-ink" : "text-ink-muted"}`} aria-hidden>
                  {changed ? "●" : saved ? "✓" : "·"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

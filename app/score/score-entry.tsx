"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { SectionLabel } from "../components/ui/page-title";
import { ScoreMark } from "../components/ui/score-mark";
import { Stepper } from "../components/ui/stepper";
import { StrokeDots } from "../components/ui/stroke-dots";
import { Tag } from "../components/ui/tag";
import { HOLES, LIVE_THRU, PLAYERS, ROUND, type Player } from "@/lib/fake-data";
import { adjustedGross, strokesOnHole } from "@/lib/scoring";

// Sample: you are scoring for foursome 1.
const FOURSOME = PLAYERS.filter((p) => p.foursome === 1);
const START_HOLE = LIVE_THRU[1]; // index of the next hole to play

type Entry = { gross: number; putts: number };
type BeerPuttCall = { putter: string; callers: string[] };

function initialScores(): Record<number, Record<string, Entry>> {
  const out: Record<number, Record<string, Entry>> = {};
  HOLES.forEach((h, i) => {
    out[i] = {};
    for (const p of FOURSOME) {
      out[i][p.id] =
        i < START_HOLE
          ? { gross: ROUND[p.id].gross[i], putts: ROUND[p.id].putts[i] }
          : { gross: h.par + strokesOnHole(p.courseHcp, h.strokeIndex), putts: 2 };
    }
  });
  return out;
}

export function ScoreEntry() {
  const [holeIdx, setHoleIdx] = useState(START_HOLE);
  const [scores, setScores] = useState(initialScores);
  const [ctp, setCtp] = useState<Record<number, string | null>>({});
  const [beer, setBeer] = useState<Record<number, BeerPuttCall[]>>({});
  const [draft, setDraft] = useState<BeerPuttCall | null>(null);

  const hole = HOLES[holeIdx];
  const isPar3 = hole.par === 3;
  const holeBeer = beer[holeIdx] ?? [];

  function update(playerId: string, patch: Partial<Entry>) {
    setScores((s) => ({ ...s, [holeIdx]: { ...s[holeIdx], [playerId]: { ...s[holeIdx][playerId], ...patch } } }));
  }

  function goTo(i: number) {
    setHoleIdx(i);
    setDraft(null);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Hole header */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="label text-ink-muted">Foursome 1 · Hole {hole.number} of 18</span>
          <h1 className="title">Hole {hole.number}</h1>
        </div>
        <div className="flex gap-2">
          <Tag tone="neutral">Par {hole.par}</Tag>
          <Tag tone="neutral">SI {hole.strokeIndex}</Tag>
        </div>
      </div>

      <HoleStrip current={holeIdx} onPick={goTo} />

      {/* One card per player */}
      <ul className="flex flex-col gap-3">
        {FOURSOME.map((p) => {
          const e = scores[holeIdx][p.id];
          const strokes = strokesOnHole(p.courseHcp, hole.strokeIndex);
          const counted = adjustedGross(e.gross, hole.par, strokes);
          return (
            <Card as="li" key={p.id} className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-3">
                  <span className="heading">{p.name}</span>
                  <StrokeDots count={strokes} />
                </span>
                <span className="flex items-center gap-2">
                  {e.putts >= 3 && <Tag tone="amber">3-putt · Snake</Tag>}
                </span>
              </div>

              <Stepper label={`${p.name} strokes`} value={e.gross} onChange={(gross) => update(p.id, { gross, putts: Math.min(e.putts, gross - 1) })} />
              <div className="flex items-center justify-between gap-3">
                <ScoreMark gross={e.gross} par={hole.par} />
                <span className="body text-ink-muted">Net {counted - strokes}</span>
              </div>
              {counted < e.gross && (
                <p className="caption text-ink-muted">Counts as {counted} for net double bogey</p>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className="label text-ink-muted">Putts</span>
                <Stepper size="small" min={0} max={Math.max(0, e.gross - 1)} label={`${p.name} putts`} value={e.putts} onChange={(putts) => update(p.id, { putts })} />
              </div>
            </Card>
          );
        })}
      </ul>

      {/* Side games for this hole */}
      {isPar3 && (
        <Card className="flex flex-col gap-3">
          <SectionLabel>Closest to the Pin</SectionLabel>
          <ChipPicker
            players={FOURSOME}
            selected={ctp[holeIdx] ? [ctp[holeIdx]!] : []}
            onToggle={(id) => setCtp((s) => ({ ...s, [holeIdx]: s[holeIdx] === id ? null : id }))}
          />
          <p className="caption text-ink-muted">Tap who is closest in your group. The other foursome adds theirs.</p>
        </Card>
      )}

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <SectionLabel>Beer Putt</SectionLabel>
          {!draft && (
            <Button variant="secondary" onClick={() => setDraft({ putter: "", callers: [] })}>
              Call Beer Putt
            </Button>
          )}
        </div>

        {holeBeer.length === 0 && !draft && <p className="caption text-ink-muted">No Beer Putts on this hole.</p>}

        {holeBeer.map((b, i) => {
          const putts = scores[holeIdx][b.putter].putts;
          const made = putts <= 2;
          const putter = FOURSOME.find((p) => p.id === b.putter)!;
          return (
            <div key={i} className="flex items-center justify-between gap-3 rounded-control border border-line bg-surface-sunken px-3 py-2">
              <span className="body">
                <b>{putter.name}</b> called by {b.callers.map((c) => FOURSOME.find((p) => p.id === c)!.name).join(", ")}
              </span>
              <Tag tone={made ? "go" : "neutral"}>{made ? `✓ Made in ${putts}` : `✕ Missed, ${putts} putts`}</Tag>
            </div>
          );
        })}

        {draft && (
          <div className="flex flex-col gap-3 rounded-control border border-line bg-surface-sunken p-3">
            <span className="caption text-ink-muted">Who is putting?</span>
            <ChipPicker
              players={FOURSOME}
              selected={draft.putter ? [draft.putter] : []}
              onToggle={(id) => setDraft({ putter: id, callers: draft.callers.filter((c) => c !== id) })}
            />
            <span className="caption text-ink-muted">Who called it?</span>
            <ChipPicker
              players={FOURSOME.filter((p) => p.id !== draft.putter)}
              selected={draft.callers}
              onToggle={(id) =>
                setDraft({
                  ...draft,
                  callers: draft.callers.includes(id) ? draft.callers.filter((c) => c !== id) : [...draft.callers, id],
                })
              }
            />
            <p className="caption text-ink-muted">Made or missed comes from their putts: 2 or fewer is made. No gimmes.</p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                disabled={!draft.putter || draft.callers.length === 0}
                onClick={() => {
                  setBeer((s) => ({ ...s, [holeIdx]: [...(s[holeIdx] ?? []), draft] }));
                  setDraft(null);
                }}
              >
                Save
              </Button>
              <Button variant="quiet" onClick={() => setDraft(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Hole navigation: Next hole is this screen's one pink button */}
      <div className="grid grid-cols-3 gap-3">
        <Button variant="secondary" className="px-2" aria-label="Previous hole" disabled={holeIdx === 0} onClick={() => goTo(holeIdx - 1)}>
          ← {Math.max(1, hole.number - 1)}
        </Button>
        <Button variant="primary" className="col-span-2 px-2" disabled={holeIdx === 17} onClick={() => goTo(holeIdx + 1)}>
          Save · Hole {Math.min(18, hole.number + 1)} →
        </Button>
      </div>
    </div>
  );
}

function ChipPicker({ players, selected, onToggle }: { players: Player[]; selected: string[]; onToggle: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {players.map((p) => {
        const on = selected.includes(p.id);
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(p.id)}
            className={`flex min-h-tap items-center gap-2 rounded-tag border px-3 body font-bold ${
              on ? "border-accent bg-accent text-on-accent" : "border-line-strong bg-surface-raised text-ink"
            }`}
          >
            <span aria-hidden>{on ? "✓" : "+"}</span>
            {p.name}
          </button>
        );
      })}
    </div>
  );
}

// Quick jump to any hole. Played holes show a check, the current hole is outlined.
function HoleStrip({ current, onPick }: { current: number; onPick: (i: number) => void }) {
  const currentRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [current]);
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <ol className="flex gap-2">
        {HOLES.map((h, i) => {
          const isCurrent = i === current;
          const played = i < START_HOLE;
          return (
            <li key={h.number}>
              <button
                type="button"
                ref={isCurrent ? currentRef : undefined}
                onClick={() => onPick(i)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Hole ${h.number}${played ? ", scored" : ""}`}
                className={`flex h-tap w-tap flex-col items-center justify-center rounded-control border body font-bold ${
                  isCurrent ? "border-accent-line border-neon text-neon-ink" : "border-line text-ink"
                }`}
              >
                {h.number}
                <span className="caption text-ink-muted" aria-hidden>
                  {played ? "✓" : "·"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

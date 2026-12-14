"use client";

import { useState, useTransition } from "react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Choice, Field, FormMessage } from "../components/ui/field";
import { SectionLabel } from "../components/ui/page-title";
import { Tag } from "../components/ui/tag";
import { addBeerPutt, removeBeerPutt, saveClosest, type SaveResult } from "./actions";

type Person = { id: string; name: string };
export type Closest = { playerId: string; distance: string };
export type BeerPuttEntry = { id: string; holeNumber: number; putterId: string; callerIds: string[]; made: boolean };

const OFFLINE: SaveResult = { ok: false, message: "Not saved. Check your signal and try again." };
async function attempt(fn: () => Promise<SaveResult>): Promise<SaveResult> {
  try {
    return await fn();
  } catch {
    return OFFLINE;
  }
}

/** Pick one or more players. Selected chips get a check and teal fill: never color alone. */
function ChipPicker({ players, selected, onToggle }: { players: Person[]; selected: string[]; onToggle: (id: string) => void }) {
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

// ---------- Closest to the Pin ----------

export function ClosestCard({
  eventId,
  holeNumber,
  players,
  names,
  current,
  onSaved,
}: {
  eventId: string;
  holeNumber: number;
  players: Person[];
  names: Record<string, string>;
  current: Closest | undefined;
  onSaved: (c: Closest) => void;
}) {
  const [pick, setPick] = useState<string | null>(null);
  const [distance, setDistance] = useState("");
  const [result, setResult] = useState<SaveResult | null>(null);
  const [pending, start] = useTransition();
  const ours = current && players.some((p) => p.id === current.playerId);

  return (
    <Card className="flex flex-col gap-3">
      <SectionLabel>Closest to the Pin</SectionLabel>
      <p className="body">
        {current ? (
          <>
            Closest right now: <b>{names[current.playerId] ?? "?"}</b>
            {current.distance && ` · ${current.distance}`}
            {ours && " (your group)"}
          </>
        ) : (
          <span className="text-ink-muted">Nobody yet on this hole.</span>
        )}
      </p>
      <p className="caption text-ink-muted">Someone in your group closer? Tap them and save. Missed the green? Leave it.</p>
      <ChipPicker players={players} selected={pick ? [pick] : []} onToggle={(id) => setPick(pick === id ? null : id)} />
      {pick && (
        <Field
          label="Distance (optional)"
          name={`ctp-${holeNumber}`}
          placeholder="8 ft"
          maxLength={20}
          value={distance}
          onChange={(e) => setDistance(e.target.value)}
        />
      )}
      <FormMessage state={result && !result.ok ? result : null} />
      {pick && (
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await attempt(() => saveClosest({ eventId, holeNumber, playerId: pick, distance }));
              setResult(r);
              if (r.ok) {
                onSaved({ playerId: pick, distance: distance.trim() });
                setPick(null);
                setDistance("");
              }
            })
          }
        >
          {pending ? "Saving…" : `Save ${names[pick]} as closest`}
        </Button>
      )}
    </Card>
  );
}

// ---------- Beer Putt ----------

export function BeerPuttCard({
  eventId,
  holeNumber,
  players,
  names,
  putts,
  puttsOnHole,
  onAdded,
  onRemoved,
}: {
  eventId: string;
  holeNumber: number;
  players: Person[];
  names: Record<string, string>;
  /** Beer Putts already saved on this hole by this foursome. */
  putts: BeerPuttEntry[];
  /** Putts entered on the scorecard for this hole, to suggest made or missed. */
  puttsOnHole: Record<string, number>;
  onAdded: (b: BeerPuttEntry) => void;
  onRemoved: (id: string) => void;
}) {
  const [draft, setDraft] = useState<{ putterId: string; callerIds: string[]; made: "made" | "missed" | "" } | null>(null);
  const [result, setResult] = useState<SaveResult | null>(null);
  const [pending, start] = useTransition();

  function pickPutter(id: string) {
    // Suggest the result from the scorecard: holed out in 2 putts or fewer is made.
    const putts = puttsOnHole[id];
    setDraft((d) => ({ putterId: id, callerIds: (d?.callerIds ?? []).filter((c) => c !== id), made: putts === undefined ? "" : putts <= 2 ? "made" : "missed" }));
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <SectionLabel>Beer Putt</SectionLabel>
        {!draft && (
          <Button variant="secondary" onClick={() => setDraft({ putterId: "", callerIds: [], made: "" })}>
            Call Beer Putt
          </Button>
        )}
      </div>

      {putts.length === 0 && !draft && <p className="caption text-ink-muted">No Beer Putts on this hole.</p>}

      {putts.map((b) => (
        <div key={b.id} className="flex items-center justify-between gap-3 rounded-control border border-line bg-surface-sunken px-3 py-2">
          <span className="flex flex-col">
            <span className="body">
              <b>{names[b.putterId]}</b>
            </span>
            <span className="caption text-ink-muted">Called by {b.callerIds.map((c) => names[c]).join(", ")}</span>
          </span>
          <span className="flex items-center gap-2">
            <Tag tone={b.made ? "go" : "neutral"}>{b.made ? "✓ Made" : "✕ Missed"}</Tag>
            <Button
              variant="quiet"
              className="px-2"
              aria-label={`Remove ${names[b.putterId]}'s Beer Putt`}
              disabled={pending}
              onClick={() => {
                if (!confirm(`Remove ${names[b.putterId]}'s Beer Putt?`)) return;
                start(async () => {
                  const r = await attempt(() => removeBeerPutt({ eventId, id: b.id }));
                  setResult(r);
                  if (r.ok) onRemoved(b.id);
                });
              }}
            >
              ✕
            </Button>
          </span>
        </div>
      ))}

      {draft && (
        <div className="flex flex-col gap-3 rounded-control border border-line bg-surface-sunken p-3">
          <span className="caption text-ink-muted">Who is putting?</span>
          <ChipPicker players={players} selected={draft.putterId ? [draft.putterId] : []} onToggle={pickPutter} />
          {draft.putterId && (
            <>
              <span className="caption text-ink-muted">Who called it?</span>
              <ChipPicker
                players={players.filter((p) => p.id !== draft.putterId)}
                selected={draft.callerIds}
                onToggle={(id) =>
                  setDraft({
                    ...draft,
                    callerIds: draft.callerIds.includes(id) ? draft.callerIds.filter((c) => c !== id) : [...draft.callerIds, id],
                  })
                }
              />
              <Choice
                name={`beer-result-${holeNumber}`}
                label="Holed out in 2 or fewer?"
                value={draft.made}
                onChange={(made) => setDraft({ ...draft, made })}
                options={[
                  { value: "made", label: "Made it" },
                  { value: "missed", label: "Missed" },
                ]}
              />
              <p className="caption text-ink-muted">No gimmes. Made: each caller owes them a beer. Missed: they owe each caller one.</p>
            </>
          )}
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              disabled={pending || !draft.putterId || draft.callerIds.length === 0 || draft.made === ""}
              onClick={() =>
                start(async () => {
                  const entry = { eventId, holeNumber, putterId: draft.putterId, callerIds: draft.callerIds, made: draft.made === "made" };
                  const r = await attempt(() => addBeerPutt(entry));
                  setResult(r);
                  if (r.ok && r.id) {
                    onAdded({ id: r.id, holeNumber, putterId: entry.putterId, callerIds: entry.callerIds, made: entry.made });
                    setDraft(null);
                  }
                })
              }
            >
              {pending ? "Saving…" : "Save Beer Putt"}
            </Button>
            <Button variant="quiet" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      <FormMessage state={result && !result.ok ? result : null} />
    </Card>
  );
}

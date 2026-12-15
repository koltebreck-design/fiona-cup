"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Choice, Field, FormMessage } from "../components/ui/field";
import { Switch } from "../components/ui/switch";
import { checkStrokeIndexes } from "@/lib/setup-rules";
import { saveEvent, type ActionState } from "./actions";

export type EventFormValues = {
  eventId: string | null; // null = a new round
  kind: "cup" | "regular";
  playDate: string;
  firstTee: string;
  joinCode: string;
  courseName: string;
  tees: string;
  courseRating: string;
  slope: string;
  pars: string[]; // 18
  strokeIndexes: string[]; // 18
  skinsOn: boolean;
  closestToPinOn: boolean;
  snakeOn: boolean;
  nassauOn: boolean;
  beerPuttOn: boolean;
};

const SIDE_GAMES = [
  { key: "skinsOn", name: "Skins", detail: "Lowest unique net score wins the hole. Ties carry over." },
  { key: "closestToPinOn", name: "Closest to the Pin", detail: "On every par 3." },
  { key: "snakeOn", name: "Snake", detail: "Last player to three-putt holds it." },
  { key: "nassauOn", name: "Best Ball Nassau", detail: "2-man teams inside each foursome." },
  { key: "beerPuttOn", name: "Beer Putt", detail: "Call it before the first putt. Hole out in 2 or fewer." },
] as const;

/** The last round's players, offered when starting a new round. */
export type CopyFrom = { eventId: string; count: number; label: string };

export function EventForm({ initial, copyFrom }: { initial: EventFormValues; copyFrom: CopyFrom | null }) {
  const router = useRouter();
  const isNew = initial.eventId === null;
  const [v, setV] = useState(initial);
  const [copyPlayers, setCopyPlayers] = useState(true);
  const [state, action] = useActionState<ActionState, FormData>(async (prev, data) => {
    const result = await saveEvent(prev, data);
    // A new round is saved: next step is its players.
    if (result.ok && isNew) router.push("/players");
    return result;
  }, { ok: false });
  const [pending, startTransition] = useTransition();
  const err = state.ok ? {} : (state.errors ?? {});

  const set = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => setV((s) => ({ ...s, [key]: value }));
  const setHole = (key: "pars" | "strokeIndexes", i: number, value: string) =>
    setV((s) => ({ ...s, [key]: s[key].map((x, j) => (j === i ? value : x)) }));

  const parTotal = (from: number, to: number) => v.pars.slice(from, to).reduce((sum, p) => sum + (Number(p) || 0), 0);
  // Live hint while typing, so a duplicate stroke index shows up before saving.
  const siProblem = v.strokeIndexes.every((s) => s !== "")
    ? checkStrokeIndexes(v.strokeIndexes.map((s, i) => ({ number: i + 1, par: Number(v.pars[i]), strokeIndex: Number(s) })))
    : null;

  function submit(e: FormEvent<HTMLFormElement>) {
    // Send the form without letting the browser clear it, so nothing is lost if a field needs fixing.
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="eventId" value={v.eventId ?? ""} />
      <Card>
        <CardTitle>Round</CardTitle>
        <div className="mb-4">
          <Choice
            name="kind"
            label="Type of round"
            value={v.kind}
            onChange={(kind) => set("kind", kind)}
            options={[
              { value: "cup", label: "Fiona Cup" },
              { value: "regular", label: "Regular round" },
            ]}
            error={err.kind}
          />
          <p className="caption mt-2 text-ink-muted">
            {v.kind === "cup"
              ? "The yearly Cup: the winner goes in the Hall of Fame, the highest net score carries Fiona into the Hall of Shame. One per year."
              : "Any other round. Same scoring and side games, no Fiona and no Hall of Fame or Shame."}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field className="col-span-2" label="Date" name="playDate" type="date" value={v.playDate} onChange={(e) => set("playDate", e.target.value)} error={err.playDate} />
          <Field label="First tee" name="firstTee" type="time" value={v.firstTee} onChange={(e) => set("firstTee", e.target.value)} error={err.firstTee} />
          <Field
            label="Round code"
            name="joinCode"
            inputMode="numeric"
            maxLength={4}
            value={v.joinCode}
            onChange={(e) => set("joinCode", e.target.value.replace(/\D/g, "").slice(0, 4))}
            error={err.joinCode}
            hint="4 digits players type to join"
          />
        </div>
      </Card>

      <Card>
        <CardTitle>Course</CardTitle>
        <div className="grid grid-cols-2 gap-3">
          <Field className="col-span-2" label="Course" name="courseName" value={v.courseName} onChange={(e) => set("courseName", e.target.value)} error={err.courseName} />
          <Field label="Tees" name="tees" value={v.tees} onChange={(e) => set("tees", e.target.value)} error={err.tees} placeholder="White" />
          <div className="flex flex-col gap-1">
            <span className="label text-ink-muted">Par</span>
            <span className="flex min-h-tap items-center rounded-control border border-line px-3 body font-bold">{parTotal(0, 18)}</span>
            <span className="caption text-ink-muted">Adds up the holes</span>
          </div>
          <Field label="Course rating" name="courseRating" inputMode="decimal" value={v.courseRating} onChange={(e) => set("courseRating", e.target.value)} error={err.courseRating} placeholder="70.4" />
          <Field label="Slope" name="slope" inputMode="numeric" value={v.slope} onChange={(e) => set("slope", e.target.value)} error={err.slope} placeholder="125" />
        </div>
        <p className="caption mt-3 text-ink-muted">Rating and slope are printed on the scorecard, next to the tees.</p>
      </Card>

      <Card>
        <CardTitle>Holes</CardTitle>
        <p className="caption mb-3 text-ink-muted">
          Stroke index (SI) ranks the holes from 1 (hardest) to 18 (easiest). It&apos;s on the scorecard, often as
          &quot;HCP&quot;.
        </p>
        {(err.holes || siProblem) && <p className="caption mb-3 text-danger">✕ {err.holes ?? siProblem}</p>}
        {[
          { title: "Out", from: 0 },
          { title: "In", from: 9 },
        ].map((nine) => (
          <div key={nine.title} className="mb-4 flex flex-col gap-2">
            <div className="grid grid-cols-3 gap-2 px-1 caption text-ink-muted" aria-hidden>
              <span>Hole</span>
              <span>Par</span>
              <span>SI</span>
            </div>
            {v.pars.slice(nine.from, nine.from + 9).map((par, k) => {
              const i = nine.from + k;
              const n = i + 1;
              const holeErr = err[`par-${n}`] ?? err[`si-${n}`];
              return (
                <div key={n} className="grid grid-cols-3 items-center gap-2">
                  <span className="body font-bold">Hole {n}</span>
                  <select
                    name={`par-${n}`}
                    aria-label={`Hole ${n} par`}
                    value={par}
                    onChange={(e) => setHole("pars", i, e.target.value)}
                    className="min-h-tap rounded-control border border-line-strong bg-surface-sunken px-3 body"
                  >
                    {["3", "4", "5", "6"].map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <input
                    name={`si-${n}`}
                    aria-label={`Hole ${n} stroke index`}
                    aria-invalid={holeErr ? true : undefined}
                    inputMode="numeric"
                    maxLength={2}
                    value={v.strokeIndexes[i]}
                    onChange={(e) => setHole("strokeIndexes", i, e.target.value.replace(/\D/g, "").slice(0, 2))}
                    className={`min-h-tap w-full rounded-control border bg-surface-sunken px-3 body ${
                      holeErr ? "border-accent-line border-danger" : "border-line-strong"
                    }`}
                  />
                  {holeErr && <span className="caption col-span-3 text-danger">✕ {holeErr}</span>}
                </div>
              );
            })}
            <div className="flex justify-between border-t border-line pt-2 caption text-ink-muted">
              <span>{nine.title}</span>
              <span>Par {parTotal(nine.from, nine.from + 9)}</span>
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <CardTitle>Side games</CardTitle>
        <div className="flex flex-col divide-y divide-line">
          {SIDE_GAMES.map((g) => (
            <div key={g.key}>
              {v[g.key] && <input type="hidden" name={g.key} value="on" />}
              <Switch label={g.name} detail={g.detail} on={v[g.key]} onChange={(on) => set(g.key, on)} />
            </div>
          ))}
        </div>
      </Card>

      {isNew && copyFrom && (
        <Card>
          {copyPlayers && <input type="hidden" name="copyPlayersFrom" value={copyFrom.eventId} />}
          <Switch
            label={`Copy ${copyFrom.count} players`}
            detail={`Same players and foursomes as ${copyFrom.label}. Handicaps are worked out for this course.`}
            on={copyPlayers}
            onChange={setCopyPlayers}
          />
        </Card>
      )}

      <FormMessage state={state.message ? state : null} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? "Saving…" : isNew ? "Create the round" : "Save setup"}
      </Button>
    </form>
  );
}

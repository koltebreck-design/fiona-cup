"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Choice, Field, FormMessage } from "../components/ui/field";
import { cleanStart, HOLES_CHOICES, orderRuns, playedNumbers, type HolesPlayed } from "@/lib/round-holes";
import { InfoNote } from "../components/ui/info-note";
import { Switch } from "../components/ui/switch";
import { checkStrokeIndexes } from "@/lib/setup-rules";
import type { CourseHit } from "@/lib/course-data";
import { CoursePicker } from "./course-picker";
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
  yards: string[]; // 18, blank when not known
  holesPlayed: HolesPlayed;
  startHole: number;
  skinsOn: boolean;
  closestToPinOn: boolean;
  snakeOn: boolean;
  nassauOn: boolean;
  beerPuttOn: boolean;
};

const SIDE_GAME_KEYS = ["skinsOn", "closestToPinOn", "snakeOn", "nassauOn", "beerPuttOn"] as const;

/** The last round's players, offered when starting a new round. */
export type CopyFrom = { eventId: string; count: number; label: string };

/** The course picker: whether search is switched on, and the courses picked before. */
export type CourseSearch = { ready: boolean; recent: CourseHit[] };

export function EventForm({
  initial,
  copyFrom,
  courseSearch,
}: {
  initial: EventFormValues;
  copyFrom: CopyFrom | null;
  courseSearch: CourseSearch;
}) {
  const router = useRouter();
  const isNew = initial.eventId === null;
  const [v, setV] = useState(initial);
  const [copyPlayers, setCopyPlayers] = useState(true);
  // The 18 holes stay folded away: the course search fills them in, and few people change them.
  const [holesOpen, setHolesOpen] = useState(false);
  const [state, action] = useActionState<ActionState, FormData>(async (prev, data) => {
    const result = await saveEvent(prev, data);
    // A new round is saved: next step is its players.
    if (result.ok && isNew) router.push("/players?new=1");
    return result;
  }, { ok: false });
  const [pending, startTransition] = useTransition();
  const err = state.ok ? {} : (state.errors ?? {});

  const set = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => setV((s) => ({ ...s, [key]: value }));
  const setHole = (key: "pars" | "strokeIndexes" | "yards", i: number, value: string) =>
    setV((s) => ({ ...s, [key]: s[key].map((x, j) => (j === i ? value : x)) }));

  const parTotal = (from: number, to: number) => v.pars.slice(from, to).reduce((sum, p) => sum + (Number(p) || 0), 0);
  // Live hint while typing, so a duplicate stroke index shows up before saving.
  const siProblem = v.strokeIndexes.every((s) => s !== "")
    ? checkStrokeIndexes(v.strokeIndexes.map((s, i) => ({ number: i + 1, par: Number(v.pars[i]), strokeIndex: Number(s) })))
    : null;
  const siMissing = v.strokeIndexes.filter((x) => x === "").length;
  const holeErrors = Object.keys(err).some((k) => k === "holes" || k.startsWith("par-") || k.startsWith("si-") || k.startsWith("yards-"));
  // Something to fix in the holes opens them by itself.
  const showHoles = holesOpen || holeErrors || !!siProblem;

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
          <InfoNote title="Cup or regular?">
            <p>
              The Fiona Cup is the yearly round: the winner goes in the Hall of Fame, the highest net score carries
              Fiona into the Hall of Shame. One per year.
            </p>
            <p>A regular round is any other round. Same scoring and side games, no Fiona and no Hall of Fame or Shame.</p>
          </InfoNote>
        </div>
        <div className="mb-4 flex flex-col gap-3">
          <Choice
            name="holesPlayed"
            label="Holes"
            value={v.holesPlayed}
            onChange={(hp) => setV((old) => ({ ...old, holesPlayed: hp, startHole: cleanStart(hp, old.startHole) }))}
            options={HOLES_CHOICES}
            error={err.holesPlayed}
          />
          <label className="flex flex-col gap-1">
            <span className="label text-ink-muted">Starting hole</span>
            <select
              name="startHole"
              value={v.startHole}
              onChange={(e) => set("startHole", Number(e.target.value))}
              className="min-h-tap rounded-control border border-line-strong bg-surface-sunken px-3 body"
            >
              {playedNumbers(v.holesPlayed).map((n) => (
                <option key={n} value={n}>
                  Hole {n}
                </option>
              ))}
            </select>
            <span className="caption text-ink-muted">
              {v.startHole === playedNumbers(v.holesPlayed)[0]
                ? "Scoring opens on this hole."
                : `Scoring opens on hole ${v.startHole}: holes ${orderRuns(v.holesPlayed, v.startHole)}.`}
            </span>
          </label>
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
        <CoursePicker ready={courseSearch.ready} recent={courseSearch.recent} onFill={(fill) => setV((s) => ({ ...s, ...fill }))} />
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
        <p className="caption mt-3 text-ink-muted">Rating and slope are printed on the scorecard, next to the tees. You can change anything the search filled in.</p>
      </Card>

      <Card>
        <button
          type="button"
          aria-expanded={showHoles}
          aria-controls="holes-list"
          onClick={() => setHolesOpen(!showHoles)}
          className="flex min-h-tap w-full items-center justify-between gap-3 rounded-control text-left"
        >
          <span className="flex flex-col">
            <span className="heading">Holes</span>
            <span className="caption text-ink-muted">
              Out {parTotal(0, 9)} · In {parTotal(9, 18)} · Par {parTotal(0, 18)} ·{" "}
              {siMissing === 0 ? "HCP set" : `${siMissing} HCP missing`}
            </span>
          </span>
          <span className="flex items-center gap-2 caption font-bold text-accent-ink">
            {showHoles ? "Hide" : "Show"}
            <svg aria-hidden viewBox="0 0 24 24" className={`h-6 w-6 ${showHoles ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
        {/* Folded holes are only hidden, so their values are still sent when you save. */}
        <div id="holes-list" className={showHoles ? "mt-3" : "hidden"}>
        <p className="caption mb-3 text-ink-muted">
          The hole handicap (HCP, also called stroke index) ranks the holes from 1 (hardest) to 18 (easiest). It&apos;s on
          the scorecard. Yards are optional.
        </p>
        {(err.holes || siProblem) && <p className="caption mb-3 text-danger">✕ {err.holes ?? siProblem}</p>}
        {[
          { title: "Out", from: 0 },
          { title: "In", from: 9 },
        ].map((nine) => (
          <div key={nine.title} className="mb-4 flex flex-col gap-2">
            <div className="grid grid-cols-4 gap-2 px-1 caption text-ink-muted" aria-hidden>
              <span>Hole</span>
              <span>Par</span>
              <span>HCP</span>
              <span>Yards</span>
            </div>
            {v.pars.slice(nine.from, nine.from + 9).map((par, k) => {
              const i = nine.from + k;
              const n = i + 1;
              const holeErr = err[`par-${n}`] ?? err[`si-${n}`] ?? err[`yards-${n}`];
              return (
                <div key={n} className="grid grid-cols-4 items-center gap-2">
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
                  <input
                    name={`yards-${n}`}
                    aria-label={`Hole ${n} yards`}
                    aria-invalid={err[`yards-${n}`] ? true : undefined}
                    inputMode="numeric"
                    maxLength={3}
                    value={v.yards[i]}
                    onChange={(e) => setHole("yards", i, e.target.value.replace(/\D/g, "").slice(0, 3))}
                    className={`min-h-tap w-full rounded-control border bg-surface-sunken px-3 body ${
                      err[`yards-${n}`] ? "border-accent-line border-danger" : "border-line-strong"
                    }`}
                  />
                  {holeErr && <span className="caption col-span-4 text-danger">✕ {holeErr}</span>}
                </div>
              );
            })}
            <div className="flex justify-between border-t border-line pt-2 caption text-ink-muted">
              <span>{nine.title}</span>
              <span>Par {parTotal(nine.from, nine.from + 9)}</span>
            </div>
          </div>
        ))}
        </div>
      </Card>

      {/* Side games have their own step (and screen in Settings); keep today's choices when saving here. */}
      {SIDE_GAME_KEYS.map((k) => v[k] && <input key={k} type="hidden" name={k} value="on" />)}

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
        {pending ? "Saving…" : isNew ? "Next: players" : "Save round and course"}
      </Button>
    </form>
  );
}

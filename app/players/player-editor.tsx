"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { Button } from "../components/ui/button";
import { Choice, Field, FormMessage } from "../components/ui/field";
import { foursomeChoices, manualFromAverage, playerCourseHandicap, type Course } from "@/lib/setup-rules";
import { removePlayer, savePlayer, type ActionState } from "../setup/actions";

export type EditablePlayer = {
  playerId: string | null; // null = new player
  name: string;
  foursome: string; // "" = pick the first foursome with room
  handicapType: "index" | "manual";
  handicapIndex: string;
  averageScore: string;
  nassauTeam: "" | "A" | "B";
};

export const NEW_PLAYER: EditablePlayer = {
  playerId: null,
  name: "",
  foursome: "",
  handicapType: "index",
  handicapIndex: "",
  averageScore: "",
  nassauTeam: "",
};

export function PlayerEditor({
  eventId,
  course,
  nassauOn,
  initial,
  roster,
  onDone,
  addIsPrimary = true,
}: {
  /** The add button is the screen's one primary button, unless the screen has its own (the new-round Next). */
  addIsPrimary?: boolean;
  eventId: string;
  /** Everyone in this round, to know which foursomes have room. */
  roster: Array<{ playerId: string; foursome: number }>;
  course: Course;
  nassauOn: boolean;
  initial: EditablePlayer;
  onDone?: () => void;
}) {
  const isNew = initial.playerId === null;
  const choices = foursomeChoices(roster, initial.playerId).filter((c) => !c.full);
  const firstOpen = String(choices[0]?.foursome ?? 1);
  const [v, setV] = useState(initial);
  // A new player goes in the first foursome with room, until someone picks another.
  const foursome = choices.some((c) => String(c.foursome) === v.foursome) ? v.foursome : firstOpen;
  const [state, action] = useActionState<ActionState, FormData>(async (prev, data) => {
    const result = await savePlayer(prev, data);
    if (result.ok) {
      if (isNew) setV(NEW_PLAYER);
      else onDone?.();
    }
    return result;
  }, { ok: false });
  const [removeState, removeAction] = useActionState<ActionState, FormData>(removePlayer, { ok: false });
  const [pending, start] = useTransition();
  const err = state.ok ? {} : (state.errors ?? {});
  const set = <K extends keyof EditablePlayer>(k: K, value: EditablePlayer[K]) => setV((s) => ({ ...s, [k]: value }));

  // Live preview of the course handicap while typing.
  const index = Number(v.handicapIndex.replace(",", ".").replace(/^\+/, "-"));
  const avg = Number(v.averageScore);
  const preview =
    v.handicapType === "index"
      ? v.handicapIndex !== "" && Number.isFinite(index)
        ? playerCourseHandicap({ handicapIndex: index, manualCourseHandicap: null }, course)
        : null
      : v.averageScore !== "" && Number.isFinite(avg) && avg >= 54
        ? manualFromAverage(avg, course.par)
        : null;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    start(() => action(data));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="playerId" value={v.playerId ?? ""} />
      <input type="hidden" name="handicapType" value={v.handicapType} />

      <Field label="Name" name="name" value={v.name} onChange={(e) => set("name", e.target.value)} error={err.name} autoComplete="off" />

      <Choice
        name="foursome"
        label="Foursome"
        value={foursome}
        onChange={(f) => set("foursome", f)}
        options={choices.map((c) => ({
          value: String(c.foursome),
          label: c.isNew ? `New foursome ${c.foursome}` : `Foursome ${c.foursome} · ${c.count} of 4`,
        }))}
        error={err.foursome}
      />

      <Choice
        name="handicapTypeChoice"
        label="Handicap"
        value={v.handicapType}
        onChange={(t) => set("handicapType", t)}
        options={[
          { value: "index", label: "Has an index" },
          { value: "manual", label: "No index" },
        ]}
      />

      {v.handicapType === "index" ? (
        <Field
          label="Handicap Index"
          name="handicapIndex"
          inputMode="decimal"
          placeholder="12.4"
          value={v.handicapIndex}
          onChange={(e) => set("handicapIndex", e.target.value)}
          error={err.handicapIndex}
          hint="From their golf app. Write a plus handicap as +2.1."
        />
      ) : (
        <Field
          label="Usual 18-hole score"
          name="averageScore"
          inputMode="numeric"
          placeholder="102"
          value={v.averageScore}
          onChange={(e) => set("averageScore", e.target.value.replace(/\D/g, "").slice(0, 3))}
          error={err.averageScore}
          hint="Handicap = 90% of this over par, up to 36."
        />
      )}

      {nassauOn && (
        <Choice
          name="nassauTeam"
          label="Nassau team"
          value={v.nassauTeam}
          onChange={(t) => set("nassauTeam", t)}
          options={[
            { value: "A", label: "Team A" },
            { value: "B", label: "Team B" },
            { value: "", label: "Not set" },
          ]}
        />
      )}

      <p className="body">
        Course handicap today: <b className="score">{preview ?? "–"}</b>
      </p>

      <FormMessage state={state.message ? state : removeState.message ? removeState : null} />

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant={isNew && addIsPrimary ? "primary" : "secondary"} className="grow" disabled={pending}>
          {pending ? "Saving…" : isNew ? "Add player" : "Save"}
        </Button>
        {!isNew && (
          <>
            <Button variant="quiet" onClick={onDone}>
              Cancel
            </Button>
            <Button
              variant="quiet"
              className="text-danger"
              disabled={pending}
              onClick={() => {
                if (!confirm(`Remove ${initial.name} from this round?`)) return;
                const data = new FormData();
                data.set("eventId", eventId);
                data.set("playerId", initial.playerId!);
                start(() => removeAction(data));
              }}
            >
              ✕ Remove
            </Button>
          </>
        )}
      </div>
    </form>
  );
}

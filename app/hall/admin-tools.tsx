"use client";

import { useActionState, useTransition } from "react";
import { Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Field, FormMessage } from "../components/ui/field";
import { addCarrier, linkHallProfile, removeCarrier, type Hall, type HallState } from "./actions";

/** Admin: add a year from before the app. */
export function AddCarrier({ hall }: { hall: Hall }) {
  const [state, action, pending] = useActionState<HallState, FormData>(addCarrier, { ok: false });
  return (
    <Card>
      <CardTitle>Add a past year</CardTitle>
      <form action={action} key={state.ok ? state.at : "form"} className="flex flex-col gap-4">
        <input type="hidden" name="hall" value={hall} />
        <p className="caption text-ink-muted">For the Fiona Cups before this app. A finished Cup adds itself.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Year" name="year" inputMode="numeric" placeholder="2019" required error={state.errors?.year} />
          <Field label="Net to par" name="netToPar" placeholder="+14" hint="Optional" error={state.errors?.netToPar} />
        </div>
        <Field label={hall === "fame" ? "Who won the Cup" : "Who carried Fiona"} name="name" maxLength={40} required error={state.errors?.name} />
        <Field label="Note" name="note" maxLength={120} placeholder="Course, or what went wrong" hint="Optional" error={state.errors?.note} />
        <FormMessage state={state} />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : `Add to the Hall of ${hall === "fame" ? "Fame" : "Shame"}`}
        </Button>
      </form>
    </Card>
  );
}

/** Admin: take a line down (a typo, or the wrong year). */
export function RemoveCarrier({ hall, year, name }: { hall: Hall; year: number; name: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="quiet"
      className="px-2"
      aria-label={`Remove ${name} (${year})`}
      disabled={pending}
      onClick={() => {
        if (!confirm(`Remove ${name} from ${year}?`)) return;
        start(async () => {
          const r = await removeCarrier(hall, year);
          if (!r.ok) alert(r.message);
        });
      }}
    >
      ✕
    </Button>
  );
}

/** Admin: say whose profile each year belongs to, so it counts on their public profile. */
export function LinkProfiles({
  hall,
  rows,
  profiles,
}: {
  hall: Hall;
  rows: { year: number; player_name: string; profile_id: string | null }[];
  profiles: { id: string; name: string }[];
}) {
  return (
    <Card>
      <CardTitle>Who is who</CardTitle>
      <p className="caption mb-4 text-ink-muted">
        Link each year to that person&apos;s profile, so it counts on their profile. Cups finished in the app link themselves.
      </p>
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <LinkRow key={r.year} hall={hall} row={r} profiles={profiles} />
        ))}
      </ul>
    </Card>
  );
}

function LinkRow({
  hall,
  row,
  profiles,
}: {
  hall: Hall;
  row: { year: number; player_name: string; profile_id: string | null };
  profiles: { id: string; name: string }[];
}) {
  const [pending, start] = useTransition();
  return (
    <li className="flex items-center gap-3">
      <span className="flex w-tap-big shrink-0 flex-col">
        <span className="caption font-bold text-ink-muted">{row.year}</span>
        <span className="break-words font-display font-bold">{row.player_name}</span>
      </span>
      <select
        aria-label={`Whose profile is ${row.player_name} (${row.year})?`}
        defaultValue={row.profile_id ?? ""}
        disabled={pending}
        onChange={(e) => {
          const id = e.target.value || null;
          start(async () => {
            const r = await linkHallProfile(hall, row.year, id);
            if (!r.ok) alert(r.message);
          });
        }}
        className="min-h-tap min-w-0 grow rounded-control border border-line bg-surface-sunken px-3 body text-ink"
      >
        <option value="">Not linked</option>
        {profiles.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </li>
  );
}

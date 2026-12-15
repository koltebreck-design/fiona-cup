"use client";

import { useActionState, useTransition } from "react";
import { Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Field, FormMessage } from "../components/ui/field";
import { addCarrier, removeCarrier, type HallState } from "./actions";

/** Admin: add a year from before the app. */
export function AddCarrier() {
  const [state, action, pending] = useActionState<HallState, FormData>(addCarrier, { ok: false });
  return (
    <Card>
      <CardTitle>Add a past year</CardTitle>
      <form action={action} key={state.ok ? state.at : "form"} className="flex flex-col gap-4">
        <p className="caption text-ink-muted">For the Fiona Cups before this app. A finished Cup adds itself.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Year" name="year" inputMode="numeric" placeholder="2019" required error={state.errors?.year} />
          <Field label="Net to par" name="netToPar" placeholder="+14" hint="Optional" error={state.errors?.netToPar} />
        </div>
        <Field label="Who carried Fiona" name="name" maxLength={40} required error={state.errors?.name} />
        <Field label="Note" name="note" maxLength={120} placeholder="Course, or what went wrong" hint="Optional" error={state.errors?.note} />
        <FormMessage state={state} />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Add to the Hall of Shame"}
        </Button>
      </form>
    </Card>
  );
}

/** Admin: take a line down (a typo, or the wrong year). */
export function RemoveCarrier({ year, name }: { year: number; name: string }) {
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
          const r = await removeCarrier(year);
          if (!r.ok) alert(r.message);
        });
      }}
    >
      ✕
    </Button>
  );
}

"use client";

import { useActionState } from "react";
import { Button } from "../components/ui/button";
import { Field, FormMessage } from "../components/ui/field";
import { InfoNote } from "../components/ui/info-note";
import { unlockSetup, type ActionState } from "./actions";

// Folded behind one quiet "ⓘ Admin tools" line: only the organizer needs it, so the rest of the
// group never sees a code box when they open Settings.
export function AdminUnlock() {
  const [state, action, pending] = useActionState<ActionState, FormData>(unlockSetup, { ok: false });
  return (
    <InfoNote title="Admin tools">
      <form action={action} className="flex flex-col gap-4">
        <p className="caption text-ink-muted">
          Clearing every score in a round needs the admin code. This phone stays unlocked for 30 days.
        </p>
        <Field
          label="Admin code"
          name="adminCode"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          required
        />
        <FormMessage state={state.ok ? null : state} />
        <Button type="submit" disabled={pending}>
          {pending ? "Checking…" : "Unlock admin tools"}
        </Button>
      </form>
    </InfoNote>
  );
}

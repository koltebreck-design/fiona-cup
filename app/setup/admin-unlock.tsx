"use client";

import { useActionState } from "react";
import { Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Field, FormMessage } from "../components/ui/field";
import { unlockSetup, type ActionState } from "./actions";

export function AdminUnlock() {
  const [state, action, pending] = useActionState<ActionState, FormData>(unlockSetup, { ok: false });
  return (
    <Card>
      <CardTitle>Admin tools</CardTitle>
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
    </Card>
  );
}

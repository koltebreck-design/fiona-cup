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
      <CardTitle>Admin only</CardTitle>
      <form action={action} className="flex flex-col gap-4">
        <p className="caption text-ink-muted">
          Enter the admin code to change the round and players. This phone stays unlocked for 30 days.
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
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Checking…" : "Unlock setup"}
        </Button>
      </form>
    </Card>
  );
}

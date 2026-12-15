"use client";

import { useTransition } from "react";
import { Button } from "../components/ui/button";
import { signOut, unlinkPlayer } from "./actions";

export function SignOutButton() {
  const [pending, start] = useTransition();
  return (
    <Button disabled={pending} onClick={() => start(() => signOut())}>
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}

export function UnlinkButton() {
  const [pending, start] = useTransition();
  return (
    <Button variant="quiet" disabled={pending} onClick={() => start(() => unlinkPlayer())}>
      Not me? Unlink
    </Button>
  );
}

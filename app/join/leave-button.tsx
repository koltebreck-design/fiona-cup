"use client";

import { useTransition } from "react";
import { Button } from "../components/ui/button";
import { leaveRound } from "./actions";

/** Signs this phone out of the round, to join as someone else. */
export function LeaveButton({ label = "Switch player" }: { label?: string }) {
  const [pending, start] = useTransition();
  return (
    <Button variant="quiet" disabled={pending} onClick={() => start(() => leaveRound())}>
      {pending ? "One moment…" : label}
    </Button>
  );
}

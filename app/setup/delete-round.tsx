"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { FormMessage } from "../components/ui/field";
import { deleteRound, type ActionState } from "./actions";

/**
 * "Delete this round", for whoever started it (or an admin), while it's getting ready or in
 * progress. Asks once more, in plain words, before anything is deleted.
 */
export function DeleteRound({ eventId, title, players, holesSaved }: { eventId: string; title: string; players: number; holesSaved: number }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();

  function remove() {
    start(async () => {
      const r = await deleteRound(eventId);
      if (r.ok) router.push("/");
      else setState(r);
    });
  }

  return (
    <Card className="flex flex-col gap-3">
      <CardTitle>Delete this round</CardTitle>
      {!asking ? (
        <>
          <p className="caption text-ink-muted">
            Started it by mistake, or the round isn&apos;t happening? Delete it and the app goes back to the round before.
          </p>
          <Button variant="quiet" className="text-danger" onClick={() => setAsking(true)}>
            ✕ Delete this round
          </Button>
        </>
      ) : (
        <>
          <p className="body">
            Delete <span className="font-bold">{title}</span> for good?{" "}
            {holesSaved > 0
              ? `Its ${holesSaved} hole score${holesSaved === 1 ? "" : "s"}, side games and feed go with it.`
              : "Its players, side games and feed go with it."}{" "}
            {players > 0 && "Everyone in it is signed out of it."} This can&apos;t be undone.
          </p>
          <FormMessage state={state} />
          <div className="flex flex-wrap gap-2">
            <Button variant="quiet" className="border-accent-line border-danger text-danger" disabled={pending} onClick={remove}>
              {pending ? "Deleting…" : "✕ Yes, delete it"}
            </Button>
            <Button variant="quiet" disabled={pending} onClick={() => setAsking(false)}>
              Keep the round
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

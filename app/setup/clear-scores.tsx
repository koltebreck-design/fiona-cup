"use client";

import { useState, useTransition } from "react";
import { Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { FormMessage } from "../components/ui/field";
import { clearScores, type ActionState } from "./actions";

/** After a test round: wipe its scores so the real round starts clean. */
export function ClearScores({ eventId, holesSaved }: { eventId: string; holesSaved: number }) {
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  return (
    <Card className="flex flex-col gap-3">
      <CardTitle>Scores in this round</CardTitle>
      <p className="caption text-ink-muted">
        {holesSaved > 0
          ? `${holesSaved} hole score${holesSaved === 1 ? "" : "s"} saved. After a test round, clear them so the real round starts clean.`
          : "No scores saved yet."}
      </p>
      <FormMessage state={state} />
      {holesSaved > 0 && (
        <Button
          variant="quiet"
          className="text-danger"
          disabled={pending}
          onClick={() => {
            if (!confirm("Delete every score in this round? This can't be undone.")) return;
            start(async () => setState(await clearScores(eventId)));
          }}
        >
          {pending ? "Clearing…" : "✕ Clear all scores"}
        </Button>
      )}
    </Card>
  );
}

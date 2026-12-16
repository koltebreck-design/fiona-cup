"use client";

import { useState, useTransition } from "react";
import { ButtonLink, Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { FormMessage } from "../components/ui/field";
import { Tag } from "../components/ui/tag";
import { finishRound, reopenRound, type ActionState } from "./actions";

export type FinishRoundProps = {
  eventId: string;
  isCup: boolean;
  final: boolean;
  anyScores: boolean;
  /** Who hasn't finished the round, e.g. "Bob (thru 12)". */
  notDone: string[];
};

/** End of the day: lock the scores and put up the results (and, in a Cup, the Hall of Fame and Shame). */
export function FinishRound({ eventId, isCup, final, anyScores, notDone }: FinishRoundProps) {
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();

  if (final) {
    return (
      <Card className="flex flex-col gap-3">
        <CardTitle aside={<Tag tone="neutral">✓ Final</Tag>}>Round finished</CardTitle>
        <p className="caption text-ink-muted">
          Scores are locked and the results are up.{isCup ? " The winner is in the Hall of Fame and Fiona's carrier is in the Hall of Shame." : ""} Made a mistake?
          Reopen the round, fix it, then finish again.
        </p>
        <FormMessage state={state} />
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/results?round=${eventId}`}>See scorecards</ButtonLink>
          <Button
            variant="quiet"
            disabled={pending}
            onClick={() => {
              if (!confirm(isCup ? "Reopen the round? The winner and Fiona's carrier come off the Hall of Fame and Shame until you finish again." : "Reopen the round?")) return;
              start(async () => setState(await reopenRound(eventId)));
            }}
          >
            {pending ? "Reopening…" : "↺ Reopen round"}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-3">
      <CardTitle>Finish the round</CardTitle>
      <p className="caption text-ink-muted">
        When the last putt drops: this locks every score and puts up the results
        {isCup ? ", the winner goes into the Hall of Fame and the Fiona carrier into the Hall of Shame" : ""}. You can reopen it if something needs fixing.
      </p>
      {anyScores && notDone.length > 0 && (
        <p className="caption rounded-control border border-dashed border-line-strong px-3 py-2 text-ink-muted">
          ⚠ Not finished yet: {notDone.join(", ")}
        </p>
      )}
      <FormMessage state={state} />
      {anyScores ? (
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => {
            const warn = notDone.length > 0 ? `${notDone.length} player${notDone.length === 1 ? " hasn't" : "s haven't"} finished. ` : "";
            if (!confirm(`${warn}Finish the round and lock the scores?`)) return;
            start(async () => setState(await finishRound(eventId)));
          }}
        >
          {pending ? "Finishing…" : "✓ Finish the round"}
        </Button>
      ) : (
        <p className="caption text-ink-muted">Available once scores are in.</p>
      )}
    </Card>
  );
}

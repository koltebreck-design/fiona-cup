"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { FormMessage } from "../../components/ui/field";
import { Switch } from "../../components/ui/switch";
import { saveSideGames, type ActionState, type SideGameFlags } from "../actions";

const SIDE_GAMES = [
  { key: "skinsOn", name: "Skins", detail: "Lowest unique net score wins the hole. Ties carry over." },
  { key: "closestToPinOn", name: "Closest to the Pin", detail: "On every par 3." },
  { key: "snakeOn", name: "Snake", detail: "Last player to three-putt holds it." },
  { key: "nassauOn", name: "Best Ball Nassau", detail: "2-man teams inside each foursome. Pick the teams on Players." },
  { key: "beerPuttOn", name: "Beer Putt", detail: "Call it before the first putt. Hole out in 2 or fewer." },
] as const;

/** The side-game switches. For a new round its button starts the round and goes Home. */
export function SideGamesForm({ eventId, initial, startRound }: { eventId: string; initial: SideGameFlags; startRound: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();

  function save() {
    start(async () => {
      const result = await saveSideGames(eventId, v);
      setState(result);
      if (result.ok && startRound) router.push("/");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex flex-col divide-y divide-line">
          {SIDE_GAMES.map((g) => (
            <Switch key={g.key} label={g.name} detail={g.detail} on={v[g.key]} onChange={(on) => setV((s) => ({ ...s, [g.key]: on }))} />
          ))}
        </div>
      </Card>
      <FormMessage state={state && !state.ok ? state : null} />
      {state?.ok && !startRound && <p className="caption text-go">✓ Saved</p>}
      <Button variant="primary" disabled={pending} onClick={save}>
        {pending ? "Saving…" : startRound ? "Start the round" : "Save side games"}
      </Button>
    </div>
  );
}

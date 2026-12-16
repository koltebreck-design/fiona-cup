"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Choice, FormMessage } from "../../components/ui/field";
import { Switch } from "../../components/ui/switch";
import { saveSideGames, startRound as beginRound, type ActionState, type SideGameFlags } from "../actions";

const SIDE_GAMES = [
  { key: "skinsOn", name: "Skins", detail: "Lowest unique net score wins the hole. Ties carry over." },
  { key: "closestToPinOn", name: "Closest to the Pin", detail: "On every par 3." },
  { key: "snakeOn", name: "Snake", detail: "Last player to three-putt holds it." },
  { key: "nassauOn", name: "Best Ball Nassau", detail: "2-man teams inside each foursome. Pick the teams on Players." },
  { key: "beerPuttOn", name: "Beer Putt", detail: "Call it before the first putt. Hole out in 2 or fewer." },
] as const;

const NOT_PLAYING = "none";

/**
 * The side-game switches. For a new round it also asks who is holding the phone, and its
 * button starts the round: straight to their scorecard, or Home if they aren't playing.
 */
export function SideGamesForm({
  eventId,
  initial,
  startRound,
  players = [],
  me: initialMe = "",
  nine = false,
}: {
  /** The round plays nine holes, so Nassau (front 9, back 9, overall) is off. */
  nine?: boolean;
  eventId: string;
  initial: SideGameFlags;
  startRound: boolean;
  /** This round's players, for "Which one is you?" (new round only). */
  players?: Array<{ id: string; name: string }>;
  /** The signed-in person's player, picked for "Which one is you?" to begin with. */
  me?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState(nine ? { ...initial, nassauOn: false } : initial);
  const [me, setMe] = useState(initialMe);
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();

  function save() {
    start(async () => {
      if (!startRound) {
        setState(await saveSideGames(eventId, v));
        return;
      }
      const playerId = me && me !== NOT_PLAYING ? me : null;
      const result = await beginRound(eventId, v, playerId);
      setState(result);
      if (result.ok) router.push(playerId ? "/score" : "/");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex flex-col divide-y divide-line">
          {SIDE_GAMES.map((g) => (
            <Switch
              key={g.key}
              label={g.name}
              detail={nine && g.key === "nassauOn" ? "Needs all 18 holes: it's the front 9, the back 9 and the overall." : g.detail}
              disabled={nine && g.key === "nassauOn"}
              on={v[g.key]}
              onChange={(on) => setV((s) => ({ ...s, [g.key]: on }))}
            />
          ))}
        </div>
      </Card>
      {startRound && (
        <Card>
          <Choice
            name="me"
            label="Which one is you?"
            value={me}
            onChange={setMe}
            options={[...players.map((p) => ({ value: p.id, label: p.name })), { value: NOT_PLAYING, label: "I'm not playing" }]}
          />
          <p className="caption mt-2 text-ink-muted">Your phone goes straight to your scorecard. Everyone else joins with the round code.</p>
        </Card>
      )}
      <FormMessage state={state && !state.ok ? state : null} />
      {state?.ok && !startRound && <p className="caption text-go">✓ Saved</p>}
      <Button variant="primary" disabled={pending || (startRound && !me)} onClick={save}>
        {pending ? "Saving…" : startRound ? "Start the round" : "Save side games"}
      </Button>
    </div>
  );
}

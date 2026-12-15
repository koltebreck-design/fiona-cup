"use client";

import { useState, useTransition } from "react";
import { Button } from "../components/ui/button";
import { claimPlayer } from "./actions";

// "That's me": pick your name from past rounds so your history shows up here.
export function ClaimPlayer({ players }: { players: { id: string; name: string }[] }) {
  const [choice, setChoice] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1" htmlFor="claim">
        <span className="label text-ink-muted">Your name in past rounds</span>
        <select
          id="claim"
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
          className="min-h-tap w-full rounded-control border border-line-strong bg-surface-sunken px-3 body"
        >
          <option value="">Pick your name</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <Button disabled={!choice || pending} onClick={() => start(async () => void (await claimPlayer(choice)))}>
        {pending ? "Linking…" : "That's me"}
      </Button>
    </div>
  );
}

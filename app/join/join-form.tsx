"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "../components/ui/button";
import { SectionLabel } from "../components/ui/page-title";
import { EVENT, PLAYERS } from "@/lib/fake-data";

export function JoinForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [playerId, setPlayerId] = useState<string | null>(null);
  const codeOk = code === EVENT.joinCode;
  const codeWrong = code.length === 4 && !codeOk;

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (codeOk && playerId) router.push("/score");
      }}
    >
      <label className="flex flex-col gap-2">
        <SectionLabel>Round code</SectionLabel>
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={4}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
          aria-invalid={codeWrong}
          aria-describedby="code-help"
          className="min-h-tap-big w-full rounded-control border-accent-line border-line-strong bg-surface-sunken px-4 text-center score-xl tracking-widest"
          placeholder="0000"
        />
        <span id="code-help" className="caption text-ink-muted">
          {codeWrong ? (
            <span className="text-danger">✕ That code doesn&apos;t match. Check with the organizer.</span>
          ) : codeOk ? (
            <span className="text-go">✓ Code accepted</span>
          ) : (
            <>Sample code: {EVENT.joinCode}</>
          )}
        </span>
      </label>

      <fieldset className="flex flex-col gap-2" disabled={!codeOk}>
        <legend className="mb-2">
          <SectionLabel>Who are you?</SectionLabel>
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {PLAYERS.map((p) => {
            const selected = p.id === playerId;
            return (
              <label
                key={p.id}
                className={`flex min-h-tap cursor-pointer items-center gap-3 rounded-control border px-3 ${
                  selected ? "border-accent-line border-accent bg-surface-raised" : "border-line bg-surface-raised"
                } ${codeOk ? "" : "opacity-50"}`}
              >
                <input
                  type="radio"
                  name="player"
                  value={p.id}
                  checked={selected}
                  onChange={() => setPlayerId(p.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-tag border-accent-line ${
                    selected ? "border-accent bg-accent text-on-accent" : "border-line-strong"
                  }`}
                >
                  {selected && "✓"}
                </span>
                <span className="heading">{p.name}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <Button type="submit" variant="primary" disabled={!codeOk || !playerId}>
        Join the round
      </Button>
    </form>
  );
}

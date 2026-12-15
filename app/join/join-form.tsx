"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "../components/ui/button";
import { SectionLabel } from "../components/ui/page-title";
import { enterCode, joinRound, type JoinPlayer } from "./actions";

export function JoinForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [players, setPlayers] = useState<JoinPlayer[] | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();
  const [joining, startJoin] = useTransition();

  function typeCode(raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, 4);
    setCode(next);
    setProblem(null);
    setPlayers(null);
    setPlayerId(null);
    if (next.length === 4) {
      startCheck(async () => {
        const result = await enterCode(next);
        if (result.ok) {
          setPlayers(result.players);
          setTitle(result.title);
        }
        else setProblem(result.message);
      });
    }
  }

  const foursomes = [...new Set((players ?? []).map((p) => p.foursome))].sort((a, b) => a - b);

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!players || !playerId) return;
        startJoin(async () => {
          const result = await joinRound(code, playerId);
          if (result.ok) router.push("/score");
          else setProblem(result.message ?? "Couldn't join. Try again.");
        });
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
          onChange={(e) => typeCode(e.target.value)}
          aria-invalid={problem ? true : undefined}
          aria-describedby="code-help"
          className="min-h-tap-big w-full rounded-control border-accent-line border-line-strong bg-surface-sunken px-4 text-center score-xl tracking-widest"
          placeholder="0000"
        />
        <span id="code-help" className="caption text-ink-muted" aria-live="polite">
          {checking ? (
            "Checking…"
          ) : problem ? (
            <span className="text-danger">✕ {problem}</span>
          ) : players ? (
            <span className="text-go">✓ Code accepted: {title}</span>
          ) : (
            "Whoever started the round shares this 4-digit code."
          )}
        </span>
      </label>

      {players && (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2">
            <SectionLabel>Who are you?</SectionLabel>
          </legend>
          {foursomes.map((f) => (
            <div key={f} className="flex flex-col gap-2">
              <span className="caption text-ink-muted">Foursome {f}</span>
              <div className="grid grid-cols-2 gap-2">
                {players
                  .filter((p) => p.foursome === f)
                  .map((p) => {
                    const selected = p.id === playerId;
                    return (
                      <label
                        key={p.id}
                        className={`flex min-h-tap cursor-pointer items-center gap-3 rounded-control border px-3 ${
                          selected ? "border-accent-line border-accent bg-surface-raised" : "border-line bg-surface-raised"
                        }`}
                      >
                        <input type="radio" name="player" value={p.id} checked={selected} onChange={() => setPlayerId(p.id)} className="sr-only" />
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
            </div>
          ))}
          <p className="caption text-ink-muted">You&apos;ll keep score for everyone in your foursome.</p>
        </fieldset>
      )}

      <Button type="submit" variant="primary" disabled={!players || !playerId || joining}>
        {joining ? "Joining…" : "Join the round"}
      </Button>
    </form>
  );
}

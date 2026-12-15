"use client";

import { useState, useTransition } from "react";
import { Button } from "../components/ui/button";
import { FormMessage } from "../components/ui/field";
import { PERSONAS, PERSONA_KEYS, type PersonaKey } from "@/lib/personas";
import { savePersona, type Result } from "./actions";

// "Your persona": pick who you are on the course. It brings its own mini-challenge to every
// round you join, and the whole group sees it on the Games screen.
export function PersonaPicker({ current }: { current: PersonaKey | null }) {
  const [chosen, setChosen] = useState<PersonaKey | null>(current);
  const [state, setState] = useState<Result | null>(null);
  const [open, setOpen] = useState(current === null); // with one picked, show just that one
  const [pending, start] = useTransition();

  function choose(key: PersonaKey | null) {
    setChosen(key);
    setOpen(key === null);
    start(async () => setState(await savePersona(key)));
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {PERSONA_KEYS.filter((key) => open || key === chosen).map((key) => {
          const p = PERSONAS[key];
          const on = chosen === key;
          return (
            <li key={key}>
              <button
                type="button"
                aria-pressed={on}
                disabled={pending}
                onClick={() => choose(key)}
                className={`flex min-h-tap w-full items-start gap-3 rounded-control border bg-surface-sunken px-3 py-3 text-left ${
                  on ? "border-accent-line border-accent" : "border-line"
                }`}
              >
                <span aria-hidden className="heading">{p.icon}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="body font-bold">{p.name}</span>
                    {on && (
                      <span className="rounded-tag bg-accent px-2 caption font-bold uppercase text-on-accent">✓ Yours</span>
                    )}
                  </span>
                  <span className="caption text-ink-muted">{p.line}</span>
                  <span className="caption text-ink">{p.rule}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <FormMessage state={state} />
      <div className="flex flex-wrap justify-between gap-2">
        {chosen && !open && (
          <Button disabled={pending} onClick={() => setOpen(true)}>
            Change persona
          </Button>
        )}
        {chosen && (
          <Button variant="quiet" disabled={pending} onClick={() => choose(null)}>
            No persona for me
          </Button>
        )}
      </div>
    </div>
  );
}

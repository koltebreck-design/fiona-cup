"use client";

import { useState } from "react";
import { Button, ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Switch } from "../components/ui/switch";
import { COURSE, EVENT, PLAYERS, SIDE_GAMES } from "@/lib/fake-data";

function Field({ label, defaultValue, inputMode, wide }: { label: string; defaultValue: string | number; inputMode?: "numeric" | "decimal"; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1 ${wide ? "col-span-2" : ""}`}>
      <span className="label text-ink-muted">{label}</span>
      <input
        defaultValue={defaultValue}
        inputMode={inputMode}
        className="min-h-tap rounded-control border border-line-strong bg-surface-sunken px-3 body"
      />
    </label>
  );
}

export function SetupForm() {
  const [games, setGames] = useState<Record<string, boolean>>(
    Object.fromEntries(SIDE_GAMES.map((g) => [g.id, g.on])),
  );
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSaved(true);
      }}
      onChange={() => setSaved(false)}
    >
      <Card>
        <CardTitle>Round</CardTitle>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" defaultValue="Dec 27, 2026" wide />
          <Field label="Round code" defaultValue={EVENT.joinCode} inputMode="numeric" />
          <Field label="First tee" defaultValue={EVENT.teeTime} />
        </div>
      </Card>

      <Card>
        <CardTitle>Course</CardTitle>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Course" defaultValue={COURSE.name} wide />
          <Field label="Tees" defaultValue={COURSE.tees} />
          <Field label="Par" defaultValue={COURSE.par} inputMode="numeric" />
          <Field label="Course rating" defaultValue={COURSE.rating} inputMode="decimal" />
          <Field label="Slope" defaultValue={COURSE.slope} inputMode="numeric" />
        </div>
      </Card>

      <Card>
        <CardTitle aside={<ButtonLink href="/players" variant="quiet" className="px-2">Handicaps</ButtonLink>}>
          Foursomes
        </CardTitle>
        <div className="grid grid-cols-2 gap-3">
          {([1, 2] as const).map((f) => (
            <div key={f} className="flex flex-col gap-2 rounded-control border border-line bg-surface-sunken p-3">
              <span className="label text-ink-muted">Foursome {f}</span>
              <ul className="flex flex-col gap-1">
                {PLAYERS.filter((p) => p.foursome === f).map((p) => (
                  <li key={p.id} className="heading">{p.name}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle>Side games</CardTitle>
        <div className="flex flex-col divide-y divide-line">
          {SIDE_GAMES.map((g) => (
            <Switch
              key={g.id}
              label={g.name}
              detail={g.detail}
              on={games[g.id]}
              onChange={(on) => {
                setGames((s) => ({ ...s, [g.id]: on }));
                setSaved(false);
              }}
            />
          ))}
        </div>
      </Card>

      <Button type="submit" variant="primary">Save setup</Button>
      <p className="caption text-center text-ink-muted" aria-live="polite">
        {saved ? "✓ Saved (sample only, nothing is stored yet)" : ""}
      </p>
    </form>
  );
}

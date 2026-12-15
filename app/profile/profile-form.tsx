"use client";

import { useActionState, useState } from "react";
import { Button } from "../components/ui/button";
import { Field, FormMessage } from "../components/ui/field";
import { COLOR_RING } from "../components/avatar";
import { HandicapField } from "../components/ui/handicap-field";
import { COLOR_NAMES, PROFILE_COLORS, formatIndex, type ProfileColor } from "@/lib/profile-rules";
import { saveProfile, type Result } from "./actions";

export type ProfileFormValues = {
  displayName: string;
  nickname: string | null;
  handicapIndex: number | null;
  color: ProfileColor;
};

// Name, nickname, handicap index and ring color. Every color has its name under it,
// so the color never has to speak for itself.
export function ProfileForm({ initial, isNew }: { initial: ProfileFormValues; isNew: boolean }) {
  const [state, action, pending] = useActionState<Result | null, FormData>(saveProfile, null);
  const [color, setColor] = useState<ProfileColor>(initial.color);
  const errors = state?.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Name" name="displayName" defaultValue={initial.displayName} autoComplete="name" maxLength={40} required error={errors.displayName} />
      <Field
        label="Nickname (optional)"
        name="nickname"
        defaultValue={initial.nickname ?? ""}
        maxLength={24}
        error={errors.nickname}
        hint="What the group actually calls you."
      />
      <HandicapField
        name="handicapIndex"
        label="Handicap index (optional)"
        defaultValue={initial.handicapIndex === null ? "" : formatIndex(initial.handicapIndex)}
        error={errors.handicapIndex}
        hint="Like 12.4. Tap + for a plus handicap."
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1 text-ink-muted">Your color</legend>
        <input type="hidden" name="color" value={color} />
        <div className="grid grid-cols-4 gap-2">
          {PROFILE_COLORS.map((c) => {
            const on = c === color;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => setColor(c)}
                className={`flex min-h-tap flex-col items-center gap-1 rounded-control border px-1 py-2 ${
                  on ? "border-accent-line border-ink bg-surface-sunken" : "border-line bg-surface-sunken"
                }`}
              >
                <svg aria-hidden viewBox="0 0 24 24" className={`h-8 w-8 ${COLOR_RING[c]}`}>
                  <circle cx="12" cy="12" r="10" fill="currentColor" />
                  {on && <path d="m7.5 12.5 3 3 6-7" fill="none" className="stroke-surface" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
                </svg>
                <span className={`caption ${on ? "font-bold text-ink" : "text-ink-muted"}`}>{COLOR_NAMES[c]}</span>
              </button>
            );
          })}
        </div>
        {errors.color && <span className="caption text-danger">✕ {errors.color}</span>}
      </fieldset>
      <FormMessage state={state} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? "Saving…" : isNew ? "Save my profile" : "Save changes"}
      </Button>
    </form>
  );
}

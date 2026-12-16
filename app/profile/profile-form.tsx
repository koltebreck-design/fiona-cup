"use client";

import { useActionState, useState } from "react";
import { Button } from "../components/ui/button";
import { Field, FormMessage } from "../components/ui/field";
import { HandicapField } from "../components/ui/handicap-field";
import { formatIndex, type ProfileColor } from "@/lib/profile-rules";
import { ColorPicker } from "./color-picker";
import { saveProfile, type Result } from "./actions";

export type ProfileFormValues = {
  displayName: string;
  nickname: string | null;
  handicapIndex: number | null;
  color: ProfileColor;
};

// Name, nickname, handicap index and ring color (folded into one box; see color-picker.tsx).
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
      <ColorPicker name="color" value={color} onChange={setColor} />
      {errors.color && <span className="caption text-danger">✕ {errors.color}</span>}
      <FormMessage state={state} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? "Saving…" : isNew ? "Save my profile" : "Save changes"}
      </Button>
    </form>
  );
}

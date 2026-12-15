"use client";

import { useState } from "react";
import { joinIndexText, splitIndexText } from "@/lib/profile-rules";

/**
 * The Handicap Index box with a + button beside it. Phone number pads have no + key, so a plus
 * handicap (better than scratch, written +2.1) is the + button: teal and pressed when on, with a
 * line under the box that says so (never color alone). The form gets one value, like "+2.1",
 * in a hidden input with `name`. Pass `value` and `onValue` to control it, or `defaultValue`.
 */
export function HandicapField({
  name,
  label = "Handicap Index",
  value,
  defaultValue = "",
  onValue,
  error,
  hint,
  placeholder = "12.4",
}: {
  name: string;
  label?: string;
  value?: string;
  defaultValue?: string;
  onValue?: (next: string) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
}) {
  const [own, setOwn] = useState(defaultValue);
  const text = value ?? own;
  const { plus, digits } = splitIndexText(text);
  const id = name;

  function change(nextPlus: boolean, nextDigits: string) {
    const next = joinIndexText(nextPlus, nextDigits);
    if (value === undefined) setOwn(next);
    onValue?.(next);
  }

  const note = error
    ? `✕ ${error}`
    : plus
      ? `Plus handicap: +${digits || "…"}. Tap + again to undo.`
      : (hint ?? "Tap + for a plus handicap (better than scratch).");

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="label text-ink-muted">{label}</label>
      {/* What the form sends: "+2.1", "12.4", or nothing while the box is empty. */}
      <input type="hidden" name={name} value={digits === "" ? "" : joinIndexText(plus, digits)} />
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={plus}
          aria-label="Plus handicap"
          onClick={() => change(!plus, digits)}
          className={`grid h-tap w-tap shrink-0 place-items-center rounded-control border score ${
            plus ? "border-accent bg-accent text-on-accent" : "border-line-strong glass text-ink-muted"
          }`}
        >
          +
        </button>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder={placeholder}
          value={digits}
          onChange={(e) => change(plus, splitIndexText(e.target.value).digits)}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-note`}
          className={`min-h-tap w-full rounded-control border bg-surface-sunken px-3 body ${
            error ? "border-accent-line border-danger" : "border-line-strong"
          }`}
        />
      </div>
      <span id={`${id}-note`} className={`caption ${error ? "text-danger" : "text-ink-muted"}`} aria-live="polite">
        {note}
      </span>
    </div>
  );
}

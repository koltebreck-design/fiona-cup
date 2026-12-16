"use client";

import { useId, useRef } from "react";
import { RingPaint } from "../components/avatar";
import { COLOR_GROUPS, COLOR_NAMES, type ProfileColor } from "@/lib/profile-rules";

// "Your color" on the Profile form. Folded by default: one box with your ring color and its
// name. Tapping it opens a pop-up with every color, grouped (Classic, Bold, Metallic,
// Gradient); tapping one picks it and closes the pop-up. Every color has its name under it,
// so the color never has to speak for itself.
export function ColorPicker({ name, value, onChange }: { name: string; value: ProfileColor; onChange: (c: ProfileColor) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <div className="flex flex-col gap-2">
      <span className="label text-ink-muted">Your color</span>
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        className="glass flex min-h-tap items-center gap-3 rounded-control border border-line px-4 py-2 text-left"
      >
        <Swatch color={value} size={32} />
        <span className="body grow font-bold text-ink">{COLOR_NAMES[value]}</span>
        <span className="caption text-accent-ink">Change</span>
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 text-ink-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        // A tap on the dimmed page around the pop-up closes it.
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="color-dialog rounded-card border border-line bg-surface-raised p-0 text-ink">
        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="heading">Pick your color</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="flex min-h-tap min-w-tap items-center justify-center rounded-control body font-semibold text-accent-ink"
            >
              Done
            </button>
          </div>
          {COLOR_GROUPS.map((g) => (
            <fieldset key={g.name} className="flex flex-col gap-2">
              <legend className="label mb-2 text-ink-muted">{g.name}</legend>
              <div className="grid grid-cols-4 gap-2">
                {g.colors.map((c) => {
                  const on = c === value;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        onChange(c);
                        dialog.current?.close();
                      }}
                      className={`flex min-h-tap flex-col items-center gap-1 rounded-control border px-1 py-2 ${
                        on ? "border-accent-line border-ink bg-surface-sunken" : "border-line bg-surface-sunken"
                      }`}
                    >
                      <Swatch color={c} size={32} checked={on} />
                      <span className={`caption ${on ? "font-bold text-ink" : "text-ink-muted"}`}>{COLOR_NAMES[c]}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      </dialog>
    </div>
  );
}

/** A filled circle in a ring color (solid, gradient or metallic), with a tick when picked. */
function Swatch({ color, size, checked = false }: { color: ProfileColor; size: number; checked?: boolean }) {
  const paint = useId();
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} className="shrink-0">
      <defs>
        <RingPaint id={paint} color={color} />
      </defs>
      <circle cx="12" cy="12" r="10" fill={`url(#${paint})`} />
      {checked && <path d="m7.5 12.5 3 3 6-7" fill="none" className="stroke-surface" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

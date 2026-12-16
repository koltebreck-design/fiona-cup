"use client";

// On/off switch, outlined like the choice buttons: white outline and white knob on the right when on,
// a faded gray outline with the knob on the left when off. The word says On or Off too, so it never
// relies on color alone.
export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-6 w-12 shrink-0 items-center rounded-control border-accent-line p-1 ${
        on ? "justify-end border-ink" : "justify-start border-line-strong"
      }`}
    >
      <span className={`h-3 w-3 rounded-tag ${on ? "bg-ink" : "bg-ink-muted"}`} />
    </span>
  );
}

export function Switch({
  on,
  onChange,
  label,
  detail,
  disabled = false,
}: {
  on: boolean;
  /** Can't be switched (the detail says why); shows Off, dimmed. */
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label: string;
  detail?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`flex min-h-tap w-full items-center justify-between gap-4 rounded-control py-2 text-left ${disabled ? "opacity-50" : ""}`}
    >
      <span className="flex flex-col">
        <span className="body font-bold">{label}</span>
        {detail && <span className="caption text-ink-muted">{detail}</span>}
      </span>
      <span className="flex items-center gap-3">
        <span className="label w-8 text-right text-ink-muted">{on ? "On" : "Off"}</span>
        <SwitchTrack on={on} />
      </span>
    </button>
  );
}

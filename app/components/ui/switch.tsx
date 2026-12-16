"use client";

// On/off switch in teal. The knob moves and the word says On or Off, so it never relies on color alone.
export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-6 w-12 shrink-0 items-center rounded-control border-accent-line border-accent p-1 ${
        on ? "justify-end bg-accent" : "justify-start bg-surface-sunken"
      }`}
    >
      <span className={`h-3 w-3 rounded-tag ${on ? "bg-on-accent" : "bg-accent"}`} />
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

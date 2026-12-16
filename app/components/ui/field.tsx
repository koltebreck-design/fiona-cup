import type { ComponentProps, ReactNode } from "react";

// A labelled input with room for an error. Errors use a word and an ✕, not only red.
export function Field({
  label,
  error,
  hint,
  className = "",
  ...input
}: ComponentProps<"input"> & { label: string; error?: string; hint?: ReactNode }) {
  const id = input.id ?? input.name;
  return (
    <label className={`flex flex-col gap-1 ${className}`} htmlFor={id}>
      <span className="label text-ink-muted">{label}</span>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        className={`min-h-tap w-full rounded-control border bg-surface-sunken px-3 body ${
          error ? "border-accent-line border-danger" : "border-line-strong"
        }`}
        {...input}
      />
      {(error || hint) && (
        <span id={`${id}-note`} className={`caption ${error ? "text-danger" : "text-ink-muted"}`}>
          {error ? `✕ ${error}` : hint}
        </span>
      )}
    </label>
  );
}

/** Success or problem message after saving. */
export function FormMessage({ state }: { state: { ok: boolean; message?: string } | null }) {
  if (!state?.message) return <p aria-live="polite" className="sr-only" />;
  return (
    <p
      aria-live="polite"
      className={`caption rounded-control border px-3 py-2 ${
        state.ok ? "border-go text-go" : "border-accent-line border-danger text-danger"
      }`}
    >
      {state.ok ? "✓ " : "✕ "}
      {state.message}
    </p>
  );
}

/** Pick-one buttons (like foursome 1 / 2) that send a normal form value. */
/**
 * The look of a pick-one or pick-many button: the chosen one gets a white outline on a raised
 * tile and bright text (plus a check, so it never relies on color); the others fade to grey.
 */
export function choiceClass(on: boolean): string {
  return on ? "border-ink bg-surface-raised text-ink" : "border-line-strong text-ink-muted";
}

export function Choice<T extends string>({
  name,
  label,
  value,
  options,
  onChange,
  error,
}: {
  name: string;
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  error?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="label mb-1 text-ink-muted">{label}</legend>
      <input type="hidden" name={name} value={value} />
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`flex min-h-tap items-center gap-2 rounded-tag border px-3 body font-bold ${
                choiceClass(on)
              }`}
            >
              <span aria-hidden>{on ? "✓" : ""}</span>
              {o.label}
            </button>
          );
        })}
      </div>
      {error && <span className="caption text-danger">✕ {error}</span>}
    </fieldset>
  );
}

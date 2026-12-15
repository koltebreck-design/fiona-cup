// The three steps of starting a round, shown at the top of each: Round, Players, Side games.
// The bar and the word both change (✓ on finished steps), so it never relies on color alone.
const STEPS = ["Round", "Players", "Side games"] as const;

export function RoundSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="New round steps" className="flex gap-2">
      {STEPS.map((name, i) => {
        const n = i + 1;
        const done = n < current;
        const on = n === current;
        return (
          <li key={name} aria-current={on ? "step" : undefined} className="flex flex-1 flex-col gap-2">
            <span aria-hidden className={`border-t-accent-line ${on ? "border-primary" : done ? "border-accent" : "border-line"}`} />
            <span className={`caption font-bold ${on ? "text-ink" : done ? "text-accent-ink" : "text-ink-muted"}`}>
              {done ? "✓ " : ""}
              {n}. {name}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

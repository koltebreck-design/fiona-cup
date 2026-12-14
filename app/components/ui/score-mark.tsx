import { scoreName } from "@/lib/scoring";

// Golf scorecard marks: circles under par, squares over par, always with the word.
export function ScoreMark({ gross, par, showWord = true }: { gross: number; par: number; showWord?: boolean }) {
  const name = scoreName(gross, par);
  const diff = gross - par;
  const shape =
    diff <= -2
      ? "rounded-full border-accent-line border-accent outline-2 outline-solid outline-accent outline-offset-2"
      : diff === -1
        ? "rounded-full border-accent-line border-accent"
        : diff === 0
          ? "border-accent-line border-transparent"
          : diff === 1
            ? "rounded-tag border-accent-line border-line-strong"
            : "rounded-tag border-accent-line border-line-strong outline-2 outline-solid outline-line-strong outline-offset-2";
  return (
    <span className="inline-flex items-center gap-3">
      <span className={`inline-flex h-8 w-8 items-center justify-center body font-bold ${shape}`}>{gross}</span>
      {showWord && <span className="caption text-ink-muted">{name}</span>}
    </span>
  );
}

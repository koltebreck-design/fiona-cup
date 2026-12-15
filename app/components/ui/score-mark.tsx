import { scoreName } from "@/lib/scoring";

// Golf scorecard marks: circles under par, squares over par, always with the word.
// size "sm" is the compact mark for scorecards.
export function ScoreMark({
  gross,
  par,
  showWord = true,
  size = "md",
}: {
  gross: number;
  par: number;
  showWord?: boolean;
  size?: "md" | "sm";
}) {
  const name = scoreName(gross, par);
  const diff = gross - par;
  const shape =
    diff <= -2
      ? `rounded-full border-accent-line border-accent outline-2 outline-solid outline-accent ${size === "sm" ? "outline-offset-1" : "outline-offset-2"}`
      : diff === -1
        ? "rounded-full border-accent-line border-accent"
        : diff === 0
          ? "border-accent-line border-transparent"
          : diff === 1
            ? "rounded-tag border-accent-line border-line-strong"
            : `rounded-tag border-accent-line border-line-strong outline-2 outline-solid outline-line-strong ${size === "sm" ? "outline-offset-1" : "outline-offset-2"}`;
  return (
    <span className="inline-flex items-center gap-3">
      <span
        className={`inline-flex items-center justify-center font-bold ${size === "sm" ? "h-6 w-6 caption" : "h-8 w-8 body"} ${shape}`}
      >
        {gross}
      </span>
      {showWord ? <span className="caption text-ink-muted">{name}</span> : <span className="sr-only">{name}</span>}
    </span>
  );
}

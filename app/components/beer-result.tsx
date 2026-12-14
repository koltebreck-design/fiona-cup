import { Tag } from "./ui/tag";

/** Made, missed, or waiting for the hole to be scored: a mark plus a word. */
export function BeerResult({ made, putts }: { made: boolean | null; putts?: number }) {
  const n = putts === undefined ? "" : ` · ${putts} putt${putts === 1 ? "" : "s"}`;
  if (made === null) return <Tag tone="neutral">… Waiting for putts</Tag>;
  return <Tag tone={made ? "go" : "neutral"}>{made ? `✓ Made${n}` : `✕ Missed${n}`}</Tag>;
}

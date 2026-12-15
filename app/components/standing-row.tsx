import { formatToPar } from "@/lib/scoring";
import type { RowTag } from "@/lib/side-game-tags";
import { RowTags } from "./ui/tag";

export type RowData = {
  player: { name: string; courseHcp: number };
  thru: number;
  gross: number;
  net: number;
  netToPar: number;
};

// One leaderboard row with every tag the player has earned (lib/side-game-tags.ts).
// The Fiona spot also gets the pink glow.
export function StandingRow({
  row,
  position,
  tags,
  final = false,
}: {
  row: RowData;
  position: string | number;
  tags: RowTag[];
  final?: boolean;
}) {
  const started = row.thru > 0;
  const isFiona = tags.includes("fiona");
  return (
    <li
      className={`flex min-h-tap items-center gap-3 rounded-control border px-3 py-2 ${
        isFiona ? "border-transparent bg-surface-raised shadow-glow" : "border-line bg-surface-raised"
      }`}
    >
      <span className="score w-8 text-ink-muted">{position}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex flex-wrap items-center gap-2">
          <span className="heading">{row.player.name}</span>
          <RowTags tags={tags} />
        </span>
        <span className="caption text-ink-muted">
          {!started
            ? "Not started"
            : final
              ? `Gross ${row.gross} · Net ${row.net}`
              : `${row.thru === 18 ? "Finished" : `Thru ${row.thru}`} · Gross ${row.gross}`}{" "}
          · HCP {row.player.courseHcp}
        </span>
      </span>
      <span className="flex flex-col items-end">
        <span className={`score ${started ? "" : "text-ink-muted"}`}>{started ? formatToPar(row.netToPar) : "–"}</span>
        <span className="caption text-ink-muted">net</span>
      </span>
    </li>
  );
}

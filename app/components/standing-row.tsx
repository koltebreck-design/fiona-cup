import { formatToPar } from "@/lib/scoring";
import { BarTabTag, CupTag, FionaTag } from "./ui/tag";

export type RowData = {
  player: { name: string; courseHcp: number };
  thru: number;
  gross: number;
  net: number;
  netToPar: number;
};

// One leaderboard row. The Fiona spot gets the pink glow and a FIONA tag; the Cup leader
// gets a CUP tag; whoever owes the most Beer Putt beers gets a BAR TAB tag.
export function StandingRow({
  row,
  position,
  isFiona,
  isLeader,
  isBarTab = false,
  final = false,
}: {
  isBarTab?: boolean;
  row: RowData;
  position: string | number;
  isFiona: boolean;
  isLeader: boolean;
  final?: boolean;
}) {
  const started = row.thru > 0;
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
          {isLeader && <CupTag />}
          {isFiona && <FionaTag />}
          {isBarTab && <BarTabTag />}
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

import type { Standing } from "@/lib/fake-data";
import { formatToPar } from "@/lib/scoring";
import { CupTag, FionaTag } from "./ui/tag";

// One leaderboard row. The Fiona spot gets the pink glow and a FIONA tag; the leader gets a CUP tag.
export function StandingRow({
  row,
  position,
  isFiona,
  isLeader,
  final = false,
}: {
  row: Standing;
  position: number;
  isFiona: boolean;
  isLeader: boolean;
  final?: boolean;
}) {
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
        </span>
        <span className="caption text-ink-muted">
          {final ? `Gross ${row.gross} · Net ${row.net}` : `Thru ${row.thru} · Gross ${row.gross}`} · HCP {row.player.courseHcp}
        </span>
      </span>
      <span className="flex flex-col items-end">
        <span className="score">{formatToPar(row.netToPar)}</span>
        <span className="caption text-ink-muted">net</span>
      </span>
    </li>
  );
}

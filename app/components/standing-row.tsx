import type { ReactNode } from "react";
import { formatToPar } from "@/lib/scoring";
import type { RowTag } from "@/lib/side-game-tags";
import { RowTags } from "./ui/tag";

export type RowData = {
  player: { name: string; courseHcp: number };
  thru: number;
  finished: boolean;
  gross: number;
  net: number;
  netToPar: number;
};

// One leaderboard row with every tag the player has earned (lib/side-game-tags.ts).
// The Fiona spot also gets the pink glow.
// With `details` (the player's scorecard) the row is a button: tap it to open the card under it.
export function StandingRow({
  row,
  position,
  tags,
  final = false,
  details,
}: {
  row: RowData;
  position: string | number;
  tags: RowTag[];
  final?: boolean;
  details?: ReactNode;
}) {
  const isFiona = tags.includes("fiona");
  const frame = `rounded-control border ${
    isFiona ? "border-transparent bg-surface-raised shadow-glow" : "glass border-line"
  }`;
  const body = <RowBody row={row} position={position} tags={tags} final={final} />;
  if (!details) return <li className={`flex min-h-tap items-center gap-3 px-3 py-2 ${frame}`}>{body}</li>;
  return (
    <li className={frame}>
      <details className="group">
        <summary className="flex min-h-tap cursor-pointer list-none items-center gap-3 px-3 py-2">
          {body}
          <Chevron />
        </summary>
        <div className="px-3 pb-3">{details}</div>
      </details>
    </li>
  );
}

/** Points right when closed, down when open (the details element's open state). */
function Chevron() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-open:rotate-90"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

function RowBody({
  row,
  position,
  tags,
  final,
}: {
  row: RowData;
  position: string | number;
  tags: RowTag[];
  final: boolean;
}) {
  const started = row.thru > 0;
  return (
    <>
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
              : `${row.finished ? "Finished" : `Thru ${row.thru}`} · Gross ${row.gross}`}{" "}
          · HCP {row.player.courseHcp}
        </span>
      </span>
      <span className="flex flex-col items-end">
        <span className={`score ${started ? "" : "text-ink-muted"}`}>{started ? formatToPar(row.netToPar) : "–"}</span>
        <span className="caption text-ink-muted">net</span>
      </span>
    </>
  );
}

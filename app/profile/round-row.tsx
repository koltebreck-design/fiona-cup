import Link from "next/link";
import { CupTag, Tag } from "../components/ui/tag";
import { roundTitle } from "@/lib/data/event";
import { formatDay, type HistoryRound } from "@/lib/history";
import { formatToPar } from "@/lib/scoring";

// One round in someone's history (your profile and public profiles): the round, its date
// and course, and their gross score against par. Opens the round's scorecards.
export function RoundRow({ round: r, highlight = false }: { round: HistoryRound; highlight?: boolean }) {
  return (
    <Link
      href={`/results?round=${r.eventId}`}
      className={`flex min-h-tap items-center justify-between gap-3 rounded-control border glass px-4 py-2 ${
        highlight ? "border-accent-line border-accent" : "border-line"
      }`}
    >
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="body font-bold">{r.kind === "cup" ? roundTitle(r) : r.course}</span>
          {r.kind === "cup" && <CupTag />}
          {r.won && <Tag tone="amber">🏆 Won</Tag>}
          {r.status === "live" && <Tag tone="go">● In progress</Tag>}
        </span>
        <span className="caption text-ink-muted">
          {r.kind === "cup" ? `${formatDay(r.date)} · ${r.course}` : formatDay(r.date)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <span className="score">{r.holesPlayed > 0 ? r.gross : "–"}</span>
        <span className="caption text-ink-muted">
          {r.holesPlayed === 0
            ? "No scores"
            : r.holesPlayed < r.roundLength
              ? `Thru ${r.holesPlayed} · ${formatToPar(r.toPar ?? 0)}`
              : `${r.roundLength === 9 ? "9 holes · " : ""}${formatToPar(r.toPar ?? 0)}`}
        </span>
      </span>
    </Link>
  );
}

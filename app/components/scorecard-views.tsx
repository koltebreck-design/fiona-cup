import type { CardHalf, Scorecard } from "@/lib/scorecard";
import { formatToPar } from "@/lib/scoring";
import { ScoreMark } from "./ui/score-mark";

// Scorecards for the leaderboard: one player's card (opens under their row)
// and the group card with everyone on it.

/** One player's card: Out and In, hole by hole, then the totals. */
export function PlayerCard({ card, netToPar }: { card: Scorecard; netToPar: number }) {
  return (
    <div className="flex flex-col gap-4 border-t border-line pt-3">
      {/* A 9-hole round has only one of the two halves. */}
      {card.out.holes.length > 0 && <Half title="Out" half={card.out} />}
      {card.in.holes.length > 0 && <Half title="In" half={card.in} />}
      <p className="caption text-ink-muted">
        {card.gross === null
          ? "No holes played yet."
          : `Gross ${card.gross} · Net ${card.net} (${formatToPar(netToPar)})`}
        {" "}· Dots are handicap strokes.
      </p>
    </div>
  );
}

function Half({ title, half }: { title: string; half: CardHalf }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="flex items-baseline justify-between caption text-ink-muted">
        <span className="label text-ink">{title}</span>
        <span>
          Par {half.par}
          {half.gross !== null && <> · <span className="font-bold text-ink">{half.gross}</span></>}
        </span>
      </p>
    <table className="w-full table-fixed border-collapse text-center">
      <caption className="sr-only">{title === "Out" ? "Front 9" : "Back 9"}</caption>
      <tbody>
        <tr className="caption text-ink-muted">
          <th scope="row" className="w-8 text-left font-medium">Hole</th>
          {half.holes.map((h) => (
            <td key={h.number}>{h.number}</td>
          ))}
        </tr>
        <tr className="caption text-ink-muted">
          <th scope="row" className="text-left font-medium">Par</th>
          {half.holes.map((h) => (
            <td key={h.number}>{h.par}</td>
          ))}
        </tr>
        <tr>
          <th scope="row" className="text-left">
            <span className="sr-only">Score</span>
          </th>
          {half.holes.map((h) => (
            <td key={h.number} className="py-1">
              <span className="inline-flex flex-col items-center gap-1">
                {h.gross === null ? (
                  <span className="caption text-ink-muted">·</span>
                ) : (
                  <ScoreMark gross={h.gross} par={h.par} showWord={false} size="sm" />
                )}
                <Strokes count={h.strokes} />
              </span>
            </td>
          ))}
        </tr>
      </tbody>
    </table>
    </div>
  );
}

/** Tiny teal dots for handicap strokes, written out for screen readers. */
function Strokes({ count }: { count: number }) {
  if (count <= 0) return <span className="h-1" aria-hidden />;
  return (
    <span className="flex h-1 gap-1" role="img" aria-label={`${count} stroke${count > 1 ? "s" : ""}`}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="h-1 w-1 rounded-full bg-accent" />
      ))}
    </span>
  );
}

export type GroupRow = {
  id: string;
  name: string;
  netToPar: number;
  started: boolean;
  card: Scorecard;
};

/** Everyone on one card, in leaderboard order: players down the side, holes across. Scrolls sideways; names stay put. */
export function GroupCard({ rows }: { rows: GroupRow[] }) {
  const sample = rows[0]?.card;
  if (!sample) return null;
  const out = sample.out.holes;
  const back = sample.in.holes;
  // A 9-hole round has one half: show its holes and the total, without an Out or In column.
  const both = out.length > 0 && back.length > 0;

  const cell = "min-w-8 px-1 py-2 text-center";
  const total = `${cell} bg-surface-sunken font-bold`;
  const name = "sticky left-0 z-10 min-w-tap-big max-w-tap-big truncate bg-surface-raised py-2 pr-2 pl-3 text-left";
  return (
    <div className="overflow-x-auto rounded-card border border-line bg-surface-raised" tabIndex={0} aria-label="Scorecard for every player. Scroll sideways for more holes.">
      <table className="border-collapse caption">
        <thead className="text-ink-muted">
          <tr className="border-b border-line">
            <th scope="col" className={`${name} font-medium`}>Hole</th>
            {out.map((h) => <th key={h.number} scope="col" className={`${cell} font-medium`}>{h.number}</th>)}
            {both && <th scope="col" className={total}>Out</th>}
            {back.map((h) => <th key={h.number} scope="col" className={`${cell} font-medium`}>{h.number}</th>)}
            {both && <th scope="col" className={total}>In</th>}
            <th scope="col" className={total}>Tot</th>
            <th scope="col" className={`${cell} pr-3 font-bold`}>Net</th>
          </tr>
          <tr className="border-b border-line">
            <th scope="row" className={`${name} font-medium`}>Par</th>
            {out.map((h) => <td key={h.number} className={cell}>{h.par}</td>)}
            {both && <td className={total}>{sample.out.par}</td>}
            {back.map((h) => <td key={h.number} className={cell}>{h.par}</td>)}
            {both && <td className={total}>{sample.in.par}</td>}
            <td className={total}>{sample.out.par + sample.in.par}</td>
            <td className={`${cell} pr-3`} />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-line last:border-b-0">
              <th scope="row" className={`${name} font-display font-bold text-ink`}>
                {r.name}
              </th>
              {r.card.out.holes.map((h) => <ScoreCell key={h.number} gross={h.gross} par={h.par} />)}
              {both && <td className={total}>{r.card.out.gross ?? "–"}</td>}
              {r.card.in.holes.map((h) => <ScoreCell key={h.number} gross={h.gross} par={h.par} />)}
              {both && <td className={total}>{r.card.in.gross ?? "–"}</td>}
              <td className={total}>{r.card.gross ?? "–"}</td>
              <td className={`${cell} pr-3 font-bold`}>{r.started ? formatToPar(r.netToPar) : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ScoreCell({ gross, par }: { gross: number | null; par: number }) {
  return (
    <td className="min-w-8 px-1 py-1 text-center">
      {gross === null ? <span className="text-ink-muted">·</span> : <ScoreMark gross={gross} par={par} showWord={false} size="sm" />}
    </td>
  );
}

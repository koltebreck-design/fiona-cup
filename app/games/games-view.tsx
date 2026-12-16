"use client";

import { InfoNote } from "../components/ui/info-note";
import type { ReactNode } from "react";
import { Card, CardTitle } from "../components/ui/card";
import { SectionLabel } from "../components/ui/page-title";
import { Tabs } from "../components/ui/tabs";
import { Tag } from "../components/ui/tag";
import { BeerResult } from "../components/beer-result";
import { LiveBadge } from "../components/live-board";
import { useLiveScores } from "../components/use-live-scores";
import { beerBank, resolveBeerPutts } from "@/lib/beer-bank";
import type { BeerPuttRow } from "@/lib/data/beer-putts";
import type { Hole } from "@/lib/scoring";
import { matchStatus, nassau, skins, snake, type GamePlayer } from "@/lib/side-games";
import type { BoardScore } from "@/lib/standings";
import { Avatar } from "../components/avatar";
import { PERSONAS, personaStatus } from "@/lib/personas";
import type { RoundPersona } from "@/lib/data/personas";

export type GamesViewProps = {
  eventId: string;
  holes: Hole[];
  players: GamePlayer[];
  scores: BoardScore[];
  beerPutts: BeerPuttRow[] | null;
  /** Hole number → who is closest (par 3s only). */
  closest: Array<{ hole: number; playerId: string | null; distance: string | null }>;
  on: { skins: boolean; closest: boolean; snake: boolean; nassau: boolean; beer: boolean };
  /** Players in this round with a persona on their profile. */
  personas: RoundPersona[];
};

const rowClass = "flex min-h-tap items-center justify-between gap-3 rounded-control border border-line glass px-4 py-2";
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function GamesView(props: GamesViewProps) {
  const { scores: live, beerPutts, closest, state } = useLiveScores(
    props.eventId,
    props.scores,
    props.beerPutts,
    props.on.closest ? props.closest : null,
  );
  const scores = live.map((s) => ({ ...s, putts: s.putts ?? null }));
  const name = (id: string | null | undefined) => props.players.find((p) => p.id === id)?.name ?? "?";

  const tabs = [
    props.on.beer && {
      id: "beer",
      label: "Beer Bank",
      content: <BeerBankPanel putts={resolveBeerPutts(beerPutts ?? [], scores)} players={props.players} name={name} />,
    },
    props.on.skins && { id: "skins", label: "Skins", content: <SkinsPanel {...props} scores={scores} name={name} /> },
    props.on.closest && { id: "pins", label: "Pins", content: <PinsPanel {...props} closest={closest ?? props.closest} name={name} /> },
    props.on.snake && { id: "snake", label: "Snake", content: <SnakePanel scores={scores} order={props.holes.map((h) => h.number)} name={name} /> },
    props.on.nassau && { id: "nassau", label: "Nassau", content: <NassauPanel {...props} scores={scores} /> },
  ].filter((t) => t !== false);
  // Personas get a tab of their own, shown once, instead of repeating under every game.
  if (tabs.length > 0 && props.personas.length > 0) {
    tabs.push({ id: "personas", label: "Personas", content: <PersonasPanel {...props} scores={scores} inTab /> });
  }

  if (tabs.length === 0) {
    return (
      <>
        {props.personas.length > 0 && <PersonasPanel {...props} scores={scores} />}
        <Card>
          <CardTitle>No side games this round</CardTitle>
          <p className="caption text-ink-muted">Anyone can switch them on in Settings, under Side games.</p>
        </Card>
      </>
    );
  }
  return (
    <>
      <div className="flex justify-end">
        <LiveBadge state={state} />
      </div>
      <Tabs tabs={tabs} />
    </>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="caption rounded-control border border-dashed border-line-strong px-4 py-3 text-ink-muted">{children}</p>;
}

function BeerBankPanel({
  putts,
  players,
  name,
}: {
  putts: Array<BeerPuttRow & { made: boolean | null }>;
  players: GamePlayer[];
  name: (id: string) => string;
}) {
  const { balances, settleUp } = beerBank(putts, players.map((p) => p.id));
  const sorted = [...balances].sort((a, b) => b.net - a.net || name(a.playerId).localeCompare(name(b.playerId)));
  return (
    <div className="flex flex-col gap-6">
      <InfoNote>
        <p>
          Hole out in 2 putts or fewer and each caller owes you a beer. Take 3 or more and you owe each caller one. It
          comes straight from the scorecard and never changes golf scores.
        </p>
      </InfoNote>
      {putts.length === 0 ? (
        <Empty>No Beer Putts yet. Call one from the Score screen.</Empty>
      ) : (
        <>
          <section className="flex flex-col gap-2">
            <SectionLabel>Balances</SectionLabel>
            <div className="grid grid-cols-beer gap-2 px-4 caption text-ink-muted" aria-hidden>
              <span>Player</span>
              <span className="text-right">Won</span>
              <span className="text-right">Owes</span>
              <span className="text-right">Net</span>
            </div>
            <ul className="flex flex-col gap-2">
              {sorted.map((b) => (
                <li key={b.playerId} className={`${rowClass} grid grid-cols-beer`}>
                  <span className="heading min-w-0 truncate">{name(b.playerId)}</span>
                  <span className="text-right body" aria-label={`won ${b.won}`}>{b.won}</span>
                  <span className="text-right body" aria-label={`owes ${b.owed}`}>{b.owed}</span>
                  <span className="text-right body font-bold">{b.net > 0 ? `+${b.net}` : b.net < 0 ? `−${Math.abs(b.net)}` : "0"}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <SectionLabel>Settle up</SectionLabel>
            {settleUp.length === 0 ? (
              <Empty>All square: nobody owes anybody.</Empty>
            ) : (
              <ul className="flex flex-col gap-2">
                {settleUp.map((d) => (
                  <li key={`${d.fromId}-${d.toId}`} className={rowClass}>
                    <span className="body">
                      <b>{name(d.fromId)}</b> owes <b>{name(d.toId)}</b>
                    </span>
                    <Tag tone="amber">{plural(d.beers, "beer")}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <SectionLabel>Every Beer Putt</SectionLabel>
            <ul className="flex flex-col gap-2">
              {[...putts].sort((a, b) => a.holeNumber - b.holeNumber || a.createdAt.localeCompare(b.createdAt)).map((b) => (
                <li key={b.id} className={rowClass}>
                  <span className="flex flex-col">
                    <span className="body">
                      Hole {b.holeNumber}: <b>{name(b.putterId)}</b>
                    </span>
                    <span className="caption text-ink-muted">Called by {b.callerIds.map(name).join(", ")}</span>
                  </span>
                  <BeerResult made={b.made} />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function SkinsPanel({ holes, players, scores, name }: GamesViewProps & { scores: Parameters<typeof skins>[2]; name: (id: string | null) => string }) {
  const r = skins(holes, players, scores);
  const totals = [...r.totals].sort((a, b) => b[1] - a[1]);
  return (
    <div className="flex flex-col gap-3">
      <InfoNote>
        <p>Lowest unique net score wins the hole. Ties carry over. A hole is decided once everyone has played it.</p>
      </InfoNote>
      {r.nextHole && (
        <Card>
          <span className="body">
            <b>{plural(r.carry + 1, "skin")}</b> riding on hole {r.nextHole}
          </span>
        </Card>
      )}
      {totals.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionLabel>Skins won</SectionLabel>
          <ul className="flex flex-col gap-2">
            {totals.map(([id, n]) => (
              <li key={id} className={rowClass}>
                <span className="heading">{name(id)}</span>
                <Tag tone="accent">{plural(n, "skin")}</Tag>
              </li>
            ))}
          </ul>
        </section>
      )}
      {r.holes.length === 0 ? (
        <Empty>No hole decided yet.</Empty>
      ) : (
        <section className="flex flex-col gap-2">
          <SectionLabel>Hole by hole</SectionLabel>
          <ul className="flex flex-col gap-2">
            {r.holes.map((s) => (
              <li key={s.hole} className={rowClass}>
                <span className="body">Hole {s.hole}</span>
                {s.winnerId ? (
                  <span className="flex items-center gap-2">
                    <span className="heading">{name(s.winnerId)}</span>
                    <Tag tone="accent">{plural(s.value, "skin")}</Tag>
                  </span>
                ) : (
                  <Tag tone="neutral">Tie · carries</Tag>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function PinsPanel({ holes, closest, name }: GamesViewProps & { name: (id: string | null) => string }) {
  const par3s = holes.filter((h) => h.par === 3);
  return (
    <div className="flex flex-col gap-3">
      <InfoNote>
        <p>Closest to the Pin on every par 3. Each group moves the marker if they get closer.</p>
      </InfoNote>
      {par3s.length === 0 ? (
        <Empty>This course has no par 3s set up.</Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {par3s.map((h) => {
            const c = closest.find((x) => x.hole === h.number && x.playerId);
            return (
              <li key={h.number} className={rowClass}>
                <span className="body">Hole {h.number} · Par 3</span>
                {c ? (
                  <span className="flex flex-col items-end">
                    <span className="heading">{name(c.playerId)}</span>
                    {c.distance && <span className="caption text-ink-muted">{c.distance}</span>}
                  </span>
                ) : (
                  <Tag tone="neutral">Nobody yet</Tag>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function SnakePanel({ scores, order, name }: { scores: Parameters<typeof snake>[0]; order: number[]; name: (id: string) => string }) {
  const s = snake(scores, order);
  return (
    <Card className="flex flex-col gap-2">
      <CardTitle>Who has the Snake?</CardTitle>
      {s ? (
        <>
          <span className="title">{name(s.holderId)}</span>
          <span className="caption text-ink-muted">Last three-putt: hole {s.hole}. Whoever three-putts next takes it.</span>
        </>
      ) : (
        <span className="body text-ink-muted">Nobody has three-putted yet.</span>
      )}
    </Card>
  );
}

function NassauPanel({ holes, players, scores }: GamesViewProps & { scores: Parameters<typeof nassau>[2] }) {
  const matches = nassau(holes, players, scores);
  return (
    <div className="flex flex-col gap-3">
      <InfoNote>
        <p>2-man best ball inside each foursome: front 9, back 9 and overall.</p>
      </InfoNote>
      {matches.length === 0 && <Empty>No matches yet. Set two players on Team A and two on Team B in a foursome (Players screen).</Empty>}
      {matches.map((m) => (
        <Card key={m.foursome}>
          <CardTitle aside={<Tag tone="neutral">{m.thru === 18 ? "Final" : `Thru ${m.thru}`}</Tag>}>Foursome {m.foursome}</CardTitle>
          <p className="caption mb-3 text-ink-muted">
            {m.teamA.map((p) => p.name).join(" & ")} vs {m.teamB.map((p) => p.name).join(" & ")}
          </p>
          <dl className="grid grid-cols-3 gap-2">
            {(
              [
                ["Front", m.front],
                ["Back", m.back],
                ["Overall", m.total],
              ] as const
            ).map(([label, n]) => (
              <div key={label} className="flex flex-col gap-1 rounded-control border border-line bg-surface-sunken p-2">
                <dt className="label text-ink-muted">{label}</dt>
                <dd className="body font-bold">{matchStatus(n, m.teamA, m.teamB)}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ))}
    </div>
  );
}

/** "In today's round": each player's persona challenge, with how it stands where the scores can tell. */
function PersonasPanel({ eventId, holes, players, scores, personas, inTab = false }: GamesViewProps & { inTab?: boolean }) {
  const names = Object.fromEntries(players.map((p) => [p.id, p.name]));
  const playerIds = players.map((p) => p.id);
  return (
    <section className="flex flex-col gap-2">
      {!inTab && <SectionLabel>Persona challenges</SectionLabel>}
      <ul className="flex flex-col gap-2">
        {personas.map((p) => {
          const persona = PERSONAS[p.persona];
          const status = personaStatus(p.persona, { eventId, playerId: p.playerId, holes, scores, playerIds, names });
          return (
            <li key={p.playerId} className="flex gap-3 rounded-control border border-line glass px-4 py-3">
              <Avatar name={p.displayName} photoUrl={p.photoUrl} color={p.color} size={48} decorative />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-x-2">
                  <span className="body font-bold">{names[p.playerId] ?? p.displayName}</span>
                  <span className="caption font-bold text-accent-ink">
                    <span aria-hidden>{persona.icon}</span> {persona.name}
                  </span>
                </span>
                <span className="caption text-ink">{persona.rule}</span>
                {status && (
                  <span
                    className={`caption whitespace-pre-line ${status.tone === "go" ? "text-go" : status.tone === "danger" ? "text-danger" : "text-ink-muted"}`}
                  >
                    {status.text}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

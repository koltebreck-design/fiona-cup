import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SampleNotice, SectionLabel } from "../components/ui/page-title";
import { Tabs } from "../components/ui/tabs";
import { Tag } from "../components/ui/tag";
import {
  BEER_PUTTS,
  CLOSEST_TO_PIN,
  LIVE_THRU,
  beerBank,
  nassau,
  skins,
  snake,
} from "@/lib/fake-data";

const rowClass = "flex min-h-tap items-center justify-between gap-3 rounded-control border border-line bg-surface-raised px-4 py-2";

export default function GamesPage() {
  const thru = Math.min(LIVE_THRU[1], LIVE_THRU[2]);
  return (
    <Page>
      <PageTitle title="Side games" caption={`Through hole ${thru} for both foursomes`} />
      <Tabs
        tabs={[
          { id: "beer", label: "Beer Bank", content: <BeerBankPanel /> },
          { id: "skins", label: "Skins", content: <SkinsPanel thru={thru} /> },
          { id: "pins", label: "Pins", content: <PinsPanel /> },
          { id: "snake", label: "Snake", content: <SnakePanel /> },
          { id: "nassau", label: "Nassau", content: <NassauPanel /> },
        ]}
      />
      <SampleNotice />
    </Page>
  );
}

function BeerBankPanel() {
  const { balances, settleUp } = beerBank(BEER_PUTTS);
  return (
    <div className="flex flex-col gap-6">
      <p className="caption text-ink-muted">
        Make the Beer Putt and each caller owes you a beer. Miss it and you owe each caller one. Never changes golf scores.
      </p>

      <section className="flex flex-col gap-2">
        <SectionLabel>Balances</SectionLabel>
        <div className="grid grid-cols-4 gap-2 px-4 caption text-ink-muted" aria-hidden>
          <span className="col-span-1">Player</span>
          <span className="text-right">Won</span>
          <span className="text-right">Owed</span>
          <span className="text-right">Net</span>
        </div>
        <ul className="flex flex-col gap-2">
          {balances.map((b) => (
            <li key={b.player.id} className={`${rowClass} grid grid-cols-4`}>
              <span className="heading">{b.player.name}</span>
              <span className="text-right body" aria-label={`won ${b.won}`}>{b.won}</span>
              <span className="text-right body" aria-label={`owes ${b.owed}`}>{b.owed}</span>
              <span className="text-right body font-bold">
                {b.net > 0 ? `+${b.net}` : b.net < 0 ? `−${Math.abs(b.net)}` : "0"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <SectionLabel>Settle up</SectionLabel>
        <ul className="flex flex-col gap-2">
          {settleUp.map((d) => (
            <li key={`${d.from.id}-${d.to.id}`} className={rowClass}>
              <span className="body">
                <b>{d.from.name}</b> owes <b>{d.to.name}</b>
              </span>
              <Tag tone="amber">
                {d.beers} beer{d.beers > 1 ? "s" : ""}
              </Tag>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <SectionLabel>Every Beer Putt</SectionLabel>
        <ul className="flex flex-col gap-2">
          {BEER_PUTTS.map((b, i) => (
            <li key={i} className={rowClass}>
              <span className="flex flex-col">
                <span className="body">
                  Hole {b.hole}: <b>{b.putter.name}</b>
                </span>
                <span className="caption text-ink-muted">Called by {b.callers.map((c) => c.name).join(", ")}</span>
              </span>
              <Tag tone={b.made ? "go" : "neutral"}>{b.made ? "✓ Made" : "✕ Missed"}</Tag>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function SkinsPanel({ thru }: { thru: number }) {
  const results = skins(thru);
  const carry = results.at(-1)?.winner ? 0 : results.at(-1)?.value ?? 0;
  return (
    <div className="flex flex-col gap-3">
      <p className="caption text-ink-muted">Lowest unique net score wins the hole. Ties carry over to the next hole.</p>
      {carry > 0 && (
        <Card>
          <span className="body">
            <b>{carry} skins</b> riding on hole {thru + 1}
          </span>
        </Card>
      )}
      <ul className="flex flex-col gap-2">
        {results.map((s) => (
          <li key={s.hole} className={rowClass}>
            <span className="body">Hole {s.hole}</span>
            {s.winner ? (
              <span className="flex items-center gap-2">
                <span className="heading">{s.winner.name}</span>
                <Tag tone="accent">{s.value} skin{s.value > 1 ? "s" : ""}</Tag>
              </span>
            ) : (
              <Tag tone="neutral">Tie · carries</Tag>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PinsPanel() {
  return (
    <div className="flex flex-col gap-3">
      <p className="caption text-ink-muted">Closest to the Pin on every par 3.</p>
      <ul className="flex flex-col gap-2">
        {CLOSEST_TO_PIN.map((c) => (
          <li key={c.hole} className={rowClass}>
            <span className="body">Hole {c.hole} · Par 3</span>
            {c.winner ? (
              <span className="flex flex-col items-end">
                <span className="heading">{c.winner.name}</span>
                <span className="caption text-ink-muted">{c.distance}</span>
              </span>
            ) : (
              <Tag tone="neutral">Not played yet</Tag>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SnakePanel() {
  const s = snake(false);
  return (
    <Card className="flex flex-col gap-2">
      <CardTitle>Who has the Snake?</CardTitle>
      {s ? (
        <>
          <span className="title">{s.holder.name}</span>
          <span className="caption text-ink-muted">Last three-putt: hole {s.hole}. Whoever three-putts next takes it.</span>
        </>
      ) : (
        <span className="body text-ink-muted">Nobody has three-putted yet.</span>
      )}
    </Card>
  );
}

function NassauPanel() {
  const fmt = (n: number, a: string, b: string) => (n === 0 ? "All square" : `${n > 0 ? a : b} ${Math.abs(n)} up`);
  return (
    <div className="flex flex-col gap-3">
      <p className="caption text-ink-muted">2-man best ball inside each foursome: front 9, back 9 and overall.</p>
      {nassau(false).map((m) => {
        const a = m.teamA.map((p) => p.name).join(" & ");
        const b = m.teamB.map((p) => p.name).join(" & ");
        return (
          <Card key={m.foursome}>
            <CardTitle aside={<Tag tone="neutral">Thru {m.thru}</Tag>}>Foursome {m.foursome}</CardTitle>
            <p className="caption mb-3 text-ink-muted">
              {a} vs {b}
            </p>
            <dl className="grid grid-cols-3 gap-2">
              {[
                ["Front", m.front],
                ["Back", m.back],
                ["Overall", m.total],
              ].map(([label, n]) => (
                <div key={label} className="flex flex-col gap-1 rounded-control border border-line bg-surface-sunken p-2">
                  <dt className="label text-ink-muted">{label}</dt>
                  <dd className="body font-bold">{fmt(n as number, m.teamA[0].name, m.teamB[0].name)}</dd>
                </div>
              ))}
            </dl>
          </Card>
        );
      })}
    </div>
  );
}

import { LogoBadge } from "../components/logo-badge";
import { StandingRow } from "../components/standing-row";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SampleNotice, SectionLabel } from "../components/ui/page-title";
import { CupTag, FionaTag } from "../components/ui/tag";
import { CLOSEST_TO_PIN, EVENT, beerBank, BEER_PUTTS, fionaId, nassau, skins, snake, standings } from "@/lib/fake-data";
import { formatToPar } from "@/lib/scoring";

export default function ResultsPage() {
  const rows = standings(true);
  const fiona = fionaId(rows);
  const winner = rows[0];
  const loser = rows[rows.length - 1];
  const skinCounts = new Map<string, number>();
  skins(18).forEach((s) => s.winner && skinCounts.set(s.winner.name, (skinCounts.get(s.winner.name) ?? 0) + s.value));
  const snakeHolder = snake(true);
  const beerTop = beerBank(BEER_PUTTS).balances[0];

  return (
    <Page>
      <PageTitle title={`Results ${EVENT.year}`} caption="Final, after 18 holes. Ties go to the back 9 countback." />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card className="flex flex-col items-start gap-2">
          <CupTag />
          <span className="title">{winner.player.name}</span>
          <span className="caption text-ink-muted">
            Wins the Cup · Net {winner.net} ({formatToPar(winner.netToPar)})
          </span>
        </Card>
        <div className="flex flex-col gap-2 rounded-card border border-transparent bg-surface-raised p-4 shadow-glow">
          <div className="flex items-center justify-between">
            <FionaTag />
            <LogoBadge size={40} />
          </div>
          <span className="title">{loser.player.name}</span>
          <span className="caption text-ink-muted">
            Carries Fiona for a year · Net {loser.net} ({formatToPar(loser.netToPar)})
          </span>
        </div>
      </div>

      <section className="flex flex-col gap-2">
        <SectionLabel>Final standings</SectionLabel>
        <ol className="flex flex-col gap-2">
          {rows.map((r, i) => (
            <StandingRow key={r.player.id} row={r} position={i + 1} isLeader={i === 0} isFiona={r.player.id === fiona} final />
          ))}
        </ol>
      </section>

      <Card>
        <CardTitle>Side games</CardTitle>
        <dl className="flex flex-col divide-y divide-line">
          <ResultLine label="Skins" value={[...skinCounts].map(([n, c]) => `${n} ${c}`).join(" · ") || "No skins won"} />
          <ResultLine
            label="Closest to the Pin"
            value={CLOSEST_TO_PIN.map((c) => `#${c.hole} ${c.winner ? c.winner.name : "none"}`).join(" · ")}
          />
          <ResultLine label="Snake" value={snakeHolder ? `${snakeHolder.holder.name}, last 3-putt on hole ${snakeHolder.hole}` : "Nobody"} />
          <ResultLine
            label="Nassau"
            value={nassau(true)
              .map((m) => {
                const t = m.total === 0 ? "halved" : `${(m.total > 0 ? m.teamA : m.teamB).map((p) => p.name).join(" & ")} ${Math.abs(m.total)} up`;
                return `Foursome ${m.foursome}: ${t}`;
              })
              .join(" · ")}
          />
          <ResultLine label="Beer Bank" value={`${beerTop.player.name} is up ${beerTop.net} beers`} />
        </dl>
      </Card>

      <ButtonLink href="/hall-of-shame" variant="primary">See the Hall of Shame</ButtonLink>
      <SampleNotice />
    </Page>
  );
}

function ResultLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 py-3">
      <dt className="label text-ink-muted">{label}</dt>
      <dd className="body">{value}</dd>
    </div>
  );
}

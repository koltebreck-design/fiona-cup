import { ButtonLink } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SampleNotice, SectionLabel } from "../components/ui/page-title";
import { Tag } from "../components/ui/tag";
import { COURSE, PLAYERS } from "@/lib/fake-data";

export default function PlayersPage() {
  return (
    <Page>
      <PageTitle
        title="Players"
        caption={`${COURSE.name}, ${COURSE.tees} tees · Rating ${COURSE.rating} · Slope ${COURSE.slope} · Par ${COURSE.par}`}
      />

      <Card>
        <p className="caption text-ink-muted">
          Course handicap = Index × (Slope ÷ 113) + (Rating − Par), rounded. No index? A manual handicap of 90% of
          your average over par, capped at 36.
        </p>
      </Card>

      {([1, 2] as const).map((f) => (
        <section key={f} className="flex flex-col gap-2">
          <SectionLabel>Foursome {f}</SectionLabel>
          <ul className="flex flex-col gap-2">
            {PLAYERS.filter((p) => p.foursome === f).map((p) => (
              <li
                key={p.id}
                className="flex min-h-tap items-center justify-between gap-3 rounded-control border border-line bg-surface-raised px-4 py-2"
              >
                <span className="flex flex-col">
                  <span className="flex items-center gap-2">
                    <span className="heading">{p.name}</span>
                    {p.manual && <Tag tone="amber">Manual</Tag>}
                  </span>
                  <span className="caption text-ink-muted">
                    {p.index === null ? "No handicap index" : `Index ${p.index.toFixed(1)}`}
                  </span>
                </span>
                <span className="flex flex-col items-end">
                  <span className="score">{p.courseHcp}</span>
                  <span className="caption text-ink-muted">course hcp</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <ButtonLink href="/setup" variant="primary">Add a player</ButtonLink>
      <SampleNotice />
    </Page>
  );
}

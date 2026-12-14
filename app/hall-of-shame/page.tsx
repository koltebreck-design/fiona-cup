import { Page } from "../components/ui/page-shell";
import { PageTitle, SampleNotice } from "../components/ui/page-title";
import { Tag } from "../components/ui/tag";
import { HALL_OF_SHAME } from "@/lib/fake-data";
import { formatToPar } from "@/lib/scoring";

export default function HallOfShamePage() {
  const counts = new Map<string, number>();
  HALL_OF_SHAME.forEach((h) => counts.set(h.name, (counts.get(h.name) ?? 0) + 1));
  return (
    <Page>
      <PageTitle title="Hall of Shame" caption="Everyone who has carried Fiona home, by year." />
      <ol className="flex flex-col gap-2">
        {HALL_OF_SHAME.map((h) => (
          <li
            key={h.year}
            className="flex min-h-tap items-center gap-4 rounded-control border border-line bg-surface-raised px-4 py-3"
          >
            <span className="score text-ink-muted">{h.year}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex flex-wrap items-center gap-2">
                <span className="heading">{h.name}</span>
                {(counts.get(h.name) ?? 0) > 1 && <Tag tone="amber">×{counts.get(h.name)}</Tag>}
              </span>
              <span className="caption text-ink-muted">{h.note}</span>
            </span>
            <span className="flex flex-col items-end">
              <span className="score">{formatToPar(h.netToPar)}</span>
              <span className="caption text-ink-muted">net</span>
            </span>
          </li>
        ))}
      </ol>
      <SampleNotice />
    </Page>
  );
}

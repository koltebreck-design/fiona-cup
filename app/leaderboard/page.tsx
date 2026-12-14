import { StandingRow } from "../components/standing-row";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SampleNotice } from "../components/ui/page-title";
import { Tag } from "../components/ui/tag";
import { LIVE_THRU, fionaId, standings } from "@/lib/fake-data";

export default function LeaderboardPage() {
  const rows = standings(false);
  const fiona = fionaId(rows);
  return (
    <Page>
      <PageTitle
        title="Leaderboard"
        caption={`Net to par · Foursome 1 thru ${LIVE_THRU[1]}, Foursome 2 thru ${LIVE_THRU[2]}`}
        aside={<Tag tone="go">● Live</Tag>}
      />
      <ol className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <StandingRow key={r.player.id} row={r} position={i + 1} isLeader={i === 0} isFiona={r.player.id === fiona} />
        ))}
      </ol>
      <p className="caption text-ink-muted">
        Lowest net wins the Cup. Highest net carries Fiona home for the year. Ties at the end go to the back 9, then the
        last 6, last 3 and the 18th.
      </p>
      <SampleNotice />
    </Page>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { CupTag, Tag } from "../components/ui/tag";
import { loadRoundList, roundTitle, type RoundSummary } from "@/lib/data/event";
import { supabaseServer } from "@/lib/supabase/server";
import { RoundResults } from "./round-results";

// Results: every round the group has played, newest first. Tap one for its winners,
// side games and the wrap-up.

export default function ResultsPage({ searchParams }: PageProps<"/results">) {
  return (
    <Page>
      <Suspense fallback={<Card><p className="caption text-ink-muted">Loading results…</p></Card>}>
        <ResultsBody searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

/** /results lists every round; /results?round=<id> shows that round's results. */
async function ResultsBody({ searchParams }: { searchParams: PageProps<"/results">["searchParams"] }) {
  const { round } = await searchParams;
  if (typeof round === "string" && round) return <RoundResults id={round} />;
  return (
    <>
      <PageTitle title="Results" caption="Every round played in the app. Tap one for its winners and side games." />
      <RoundList />
    </>
  );
}

async function RoundList() {
  await cookies(); // read on every visit
  const list = await loadRoundList();
  if (!list.ok) {
    return (
      <Card>
        <CardTitle>Can&apos;t load the rounds</CardTitle>
        <p className="caption text-ink-muted">{list.reason}</p>
      </Card>
    );
  }
  if (list.rounds.length === 0) {
    return (
      <Card>
        <CardTitle>No rounds yet</CardTitle>
        <p className="caption text-ink-muted">Rounds show up here once one is set up. Tap GOLF on Home to start one.</p>
      </Card>
    );
  }
  // Cup winners by year, so a Cup row can say who won it.
  const won = await supabaseServer().from("cup_winners").select("year, player_name");
  const champs = new Map<number, string[]>();
  for (const w of won.data ?? []) champs.set(w.year, [...(champs.get(w.year) ?? []), w.player_name]);

  return (
    <ol className="flex flex-col gap-2">
      {list.rounds.map((r) => (
        <li key={r.id}>
          <RoundRow round={r} champs={r.kind === "cup" && r.status === "final" ? champs.get(r.year) : undefined} />
        </li>
      ))}
    </ol>
  );
}

function RoundRow({ round, champs }: { round: RoundSummary; champs?: string[] }) {
  return (
    <Link
      href={`/results?round=${round.id}`}
      className="flex min-h-tap items-center justify-between gap-3 rounded-control border border-line bg-surface-raised px-4 py-3"
    >
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="heading">{round.kind === "cup" ? roundTitle(round) : "Round"}</span>
          {round.kind === "cup" && <CupTag />}
          {round.status === "live" && <Tag tone="go">● In progress</Tag>}
          {round.status === "setup" && <Tag tone="neutral">Getting ready</Tag>}
        </span>
        <span className="caption text-ink-muted">
          {formatDay(round.play_date)} · {round.course_name}
        </span>
        {champs && champs.length > 0 && <span className="caption text-ink-muted">Won by {champs.join(" and ")}</span>}
      </span>
      <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-accent-ink" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-27" → "Dec 27, 2026", without reading the clock. */
function formatDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${MONTHS[m - 1] ?? "?"} ${d}, ${y}`;
}

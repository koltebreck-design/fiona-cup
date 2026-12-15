import { Suspense } from "react";
import { cookies } from "next/headers";
import { LogoMark } from "../components/logo-badge";
import { StandingRow } from "../components/standing-row";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SectionLabel } from "../components/ui/page-title";
import { CupTag, FionaTag, Tag } from "../components/ui/tag";
import { beerBank, resolveBeerPutts } from "@/lib/beer-bank";
import { rowTags } from "@/lib/side-game-tags";
import { isAdmin } from "@/lib/admin-session";
import { boardData, loadCurrentEvent, roundTitle, type CurrentEvent } from "@/lib/data/event";
import { fionaCarriers, winners } from "@/lib/results";
import { formatToPar } from "@/lib/scoring";
import { matchStatus, nassau, skins, snake } from "@/lib/side-games";
import { buildBoard, type Standing } from "@/lib/standings";
import type { ReactionRow } from "@/lib/reactions";
import { supabaseServer } from "@/lib/supabase/server";
import { wrapUp } from "@/lib/wrap-up";
import { WrapUp } from "./wrap-up";

export default function ResultsPage() {
  return (
    <Page>
      <Suspense
        fallback={
          <>
            <PageTitle title="Results" />
            <Card><p className="caption text-ink-muted">Loading results…</p></Card>
          </>
        }
      >
        <Results />
      </Suspense>
    </Page>
  );
}

async function Results() {
  await cookies(); // read on every visit
  const loaded = await loadCurrentEvent();
  if (loaded.state !== "ready") {
    return (
      <>
        <PageTitle title="Results" />
        <Card>
          <CardTitle>{loaded.state === "empty" ? "No round yet" : "Can't load results"}</CardTitle>
          <p className="caption text-ink-muted">{loaded.state === "empty" ? "Results appear once a round is played." : loaded.reason}</p>
        </Card>
      </>
    );
  }
  const { event } = loaded.data;
  const isCup = event.kind === "cup";
  const title = `Results · ${roundTitle(event)}`;

  if (event.status !== "final") {
    const admin = await isAdmin();
    return (
      <>
        <PageTitle title={title} caption={event.course_name} />
        <Card className="flex flex-col gap-3">
          <CardTitle aside={<Tag tone={event.status === "live" ? "go" : "neutral"}>{event.status === "live" ? "● In progress" : "Getting ready"}</Tag>}>
            Not final yet
          </CardTitle>
          <p className="caption text-ink-muted">
            The results go up when the organizer finishes the round in Setup, after the last putt.
            {isCup ? " That's when Fiona finds her new home." : ""}
          </p>
          <ButtonLink href="/leaderboard" variant="primary">See the live board</ButtonLink>
          {admin && <ButtonLink href="/setup">✓ Finish the round in Setup</ButtonLink>}
        </Card>
      </>
    );
  }
  // The Feed's reactions, for the wrap-up's "Moment of the day".
  const saved = await supabaseServer().from("reactions").select("moment_key, player_id, emoji").eq("event_id", event.id);
  const reactions: ReactionRow[] = (saved.data ?? []).map((r) => ({ momentKey: r.moment_key, playerId: r.player_id, emoji: r.emoji }));
  return <FinalResults data={loaded.data} title={title} reactions={reactions} />;
}

function FinalResults({ data, title, reactions }: { data: CurrentEvent; title: string; reactions: ReactionRow[] }) {
  const { event, closestToPin } = data;
  const isCup = event.kind === "cup";
  const b = boardData(data);
  const board = buildBoard(b.holes, b.players, b.scores, isCup);
  const top = winners(board);
  const fiona = fionaCarriers(board, isCup);
  const scores = b.scores.map((s) => ({ ...s, putts: s.putts ?? null }));
  const beers = b.beerPutts ? beerBank(resolveBeerPutts(b.beerPutts, scores), b.players.map((p) => p.id)) : null;
  // Same tags as the live board; a shared Fiona tags everyone carrying her.
  const tags = rowTags(board, { ...b, fionaIds: fiona.map((r) => r.player.id) });
  const name = (id: string | null) => b.players.find((p) => p.id === id)?.name ?? "?";
  const gamePlayers = b.players;

  const lines: Array<{ label: string; value: string }> = [];
  if (event.skins_on) {
    const r = skins(b.holes, gamePlayers, scores);
    const won = [...r.totals].sort((x, y) => y[1] - x[1]).map(([id, n]) => `${name(id)} ${n}`);
    const left = r.carry > 0 ? ` · ${r.carry} never won` : "";
    lines.push({ label: "Skins", value: won.length ? `${won.join(" · ")}${left}` : "No skins won" });
  }
  if (event.closest_to_pin_on) {
    const par3s = b.holes.filter((h) => h.par === 3);
    lines.push({
      label: "Closest to the Pin",
      value: par3s.length
        ? par3s
            .map((h) => {
              const c = closestToPin.find((x) => x.hole_number === h.number && x.player_id);
              return `#${h.number} ${c ? `${name(c.player_id)}${c.distance ? ` (${c.distance})` : ""}` : "nobody"}`;
            })
            .join(" · ")
        : "No par 3s on this course",
    });
  }
  if (event.snake_on) {
    const s = snake(scores);
    lines.push({ label: "Snake", value: s ? `${name(s.holderId)} holds it (last 3-putt on hole ${s.hole})` : "Nobody three-putted" });
  }
  if (event.nassau_on) {
    const matches = nassau(b.holes, gamePlayers, scores);
    lines.push({
      label: "Nassau",
      value: matches.length
        ? matches
            .map((m) => `Foursome ${m.foursome}: front ${matchStatus(m.front, m.teamA, m.teamB)}, back ${matchStatus(m.back, m.teamA, m.teamB)}, overall ${matchStatus(m.total, m.teamA, m.teamB)}`)
            .join(" · ")
        : "No matches set up",
    });
  }
  if (beers) {
    lines.push({
      label: "Beer Bank · settle up",
      value: beers.settleUp.length
        ? beers.settleUp.map((d) => `${name(d.fromId)} owes ${name(d.toId)} ${d.beers} beer${d.beers === 1 ? "" : "s"}`).join(" · ")
        : "All square: nobody owes anybody",
    });
  }

  const both = top.map((r) => r.player.name).join(" & ");
  return (
    <>
      <PageTitle
        title={title}
        caption={`${event.course_name} · Final. Ties go to the back 9, last 6, last 3, then the 18th.`}
        aside={<Tag tone="neutral">✓ Final</Tag>}
      />

      <WrapUp
        eventId={event.id}
        slides={wrapUp({
          ...b,
          roundTitle: roundTitle(event),
          when: `${new Date(`${event.play_date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })} · ${event.course_name}`,
          reactions,
        })}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {top.length > 0 && (
          <Card className="flex flex-col items-start gap-2">
            {isCup ? <CupTag /> : <Tag tone="accent">★ Winner</Tag>}
            <span className="title">{both}</span>
            <span className="caption text-ink-muted">
              {isCup ? (top.length > 1 ? "Share the Cup" : "Wins the Cup") : top.length > 1 ? "Tied for the win" : "Wins the round"} ·{" "}
              {summary(top[0])}
            </span>
          </Card>
        )}
        {fiona.length > 0 && (
          <div className="flex flex-col gap-2 rounded-card border border-transparent bg-surface-raised p-4 shadow-glow">
            <div className="flex items-center justify-between">
              <FionaTag />
              <LogoMark size={40} decorative />
            </div>
            <span className="title">{fiona.map((r) => r.player.name).join(" & ")}</span>
            <span className="caption text-ink-muted">
              {fiona.length > 1 ? "Tied after countback: they carry Fiona together" : "Carries Fiona for a year"} · {summary(fiona[0])}
            </span>
          </div>
        )}
      </div>

      <section className="flex flex-col gap-2">
        <SectionLabel>Final standings</SectionLabel>
        <ol className="flex flex-col gap-2">
          {board.rows.map((r) => (
            <StandingRow key={r.player.id} row={r} position={r.position} tags={tags.get(r.player.id) ?? []} final />
          ))}
        </ol>
      </section>

      {lines.length > 0 && (
        <Card>
          <CardTitle aside={<ButtonLink href="/games" variant="quiet">Details</ButtonLink>}>Side games</CardTitle>
          <dl className="flex flex-col divide-y divide-line">
            {lines.map((l) => (
              <div key={l.label} className="flex flex-col gap-1 py-3">
                <dt className="label text-ink-muted">{l.label}</dt>
                <dd className="body">{l.value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      {isCup ? (
        <ButtonLink href="/hall" variant="primary">Hall of Fame &amp; Shame</ButtonLink>
      ) : (
        <ButtonLink href="/leaderboard" variant="primary">Full leaderboard</ButtonLink>
      )}
    </>
  );
}

function summary(r: Standing): string {
  return `Net ${r.net} (${formatToPar(r.netToPar)})${r.thru < 18 ? ` · thru ${r.thru}` : ""}`;
}

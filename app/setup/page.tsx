import { Suspense } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { Tag } from "../components/ui/tag";
import { adminCodeIsSet, isAdmin } from "@/lib/admin-session";
import { loadCurrentEvent, loadJoinCode } from "@/lib/data/event";
import { AdminUnlock } from "./admin-unlock";
import { DbStatus, DbStatusLoading } from "./db-status";
import { EventForm, type EventFormValues } from "./event-form";
import { LockButton } from "./lock-button";

export default function SetupPage() {
  return (
    <Page>
      <PageTitle title="Setup" caption="Course, round code, holes and side games." aside={<Tag tone="amber">Admin</Tag>} />
      <Suspense fallback={<DbStatusLoading />}>
        <DbStatus />
      </Suspense>
      <Suspense fallback={<Card><p className="caption text-ink-muted">Loading setup…</p></Card>}>
        <SetupBody />
      </Suspense>
    </Page>
  );
}

async function SetupBody() {
  await cookies(); // read on every visit
  if (!adminCodeIsSet()) {
    return (
      <Card>
        <CardTitle>Admin code not set</CardTitle>
        <p className="caption text-ink-muted">
          Add an ADMIN_CODE setting to this project in Vercel (Settings → Environment Variables), then redeploy.
        </p>
      </Card>
    );
  }
  if (!(await isAdmin())) return <AdminUnlock />;

  const loaded = await loadCurrentEvent();
  if (loaded.state === "offline") {
    return (
      <Card>
        <CardTitle>Can&apos;t load setup</CardTitle>
        <p className="caption text-ink-muted">{loaded.reason}</p>
      </Card>
    );
  }

  let initial: EventFormValues;
  if (loaded.state === "ready") {
    const { event, holes } = loaded.data;
    const byNumber = new Map(holes.map((h) => [h.number, h]));
    initial = {
      year: String(event.year),
      playDate: event.play_date,
      firstTee: event.first_tee?.slice(0, 5) ?? "",
      joinCode: (await loadJoinCode(event.id)) ?? "",
      courseName: event.course_name,
      tees: event.tees,
      courseRating: String(event.course_rating),
      slope: String(event.slope),
      pars: Array.from({ length: 18 }, (_, i) => String(byNumber.get(i + 1)?.par ?? 4)),
      strokeIndexes: Array.from({ length: 18 }, (_, i) => String(byNumber.get(i + 1)?.stroke_index ?? "")),
      skinsOn: event.skins_on,
      closestToPinOn: event.closest_to_pin_on,
      snakeOn: event.snake_on,
      nassauOn: event.nassau_on,
      beerPuttOn: event.beer_putt_on,
    };
  } else {
    await io(); // read today's year on every visit
    const year = new Date().getFullYear();
    initial = {
      year: String(year),
      playDate: `${year}-12-27`,
      firstTee: "",
      joinCode: "",
      courseName: "",
      tees: "",
      courseRating: "",
      slope: "",
      pars: Array(18).fill("4"),
      strokeIndexes: Array(18).fill(""),
      skinsOn: true,
      closestToPinOn: true,
      snakeOn: true,
      nassauOn: false,
      beerPuttOn: true,
    };
  }

  return (
    <>
      {loaded.state === "ready" && (
        <Card className="flex items-center justify-between gap-3">
          <span className="flex flex-col">
            <span className="body font-bold">Players and handicaps</span>
            <span className="caption text-ink-muted">{loaded.data.roster.length} of 8 added</span>
          </span>
          <ButtonLink href="/players">Players</ButtonLink>
        </Card>
      )}
      <EventForm initial={initial} isNew={loaded.state === "empty"} />
      <LockButton />
    </>
  );
}

import { Suspense } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { loadCurrentEvent, loadJoinCode, roundTitle } from "@/lib/data/event";
import { courseSearchReady, recentCourses } from "@/lib/course-api";
import { EventForm, type EventFormValues } from "./event-form";
import { RoundSteps } from "./round-steps";

// Step 1 of a new round (?new=1, or when there is no round yet), or "Round and course"
// opened from Settings to change the current round.
export default function SetupPage({ searchParams }: PageProps<"/setup">) {
  return (
    <Page>
      <Suspense fallback={<Card><p className="caption text-ink-muted">Loading setup…</p></Card>}>
        <SetupBody searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function SetupBody({ searchParams }: { searchParams: PageProps<"/setup">["searchParams"] }) {
  await cookies(); // read on every visit

  const loaded = await loadCurrentEvent();
  if (loaded.state === "offline") {
    return (
      <Card>
        <CardTitle>Can&apos;t load setup</CardTitle>
        <p className="caption text-ink-muted">{loaded.reason}</p>
      </Card>
    );
  }

  const current = loaded.state === "ready" ? loaded.data : null;
  const startNew = !current || (await searchParams).new === "1";

  // A new round starts from the last round's course, so a repeat course is one tap.
  const base = current?.event;
  const byNumber = new Map((current?.allHoles ?? []).map((h) => [h.number, h]));
  const course = {
    courseName: base?.course_name ?? "",
    tees: base?.tees ?? "",
    courseRating: base ? String(base.course_rating) : "",
    slope: base ? String(base.slope) : "",
    pars: Array.from({ length: 18 }, (_, i) => String(byNumber.get(i + 1)?.par ?? 4)),
    strokeIndexes: Array.from({ length: 18 }, (_, i) => String(byNumber.get(i + 1)?.stroke_index ?? "")),
    yards: Array.from({ length: 18 }, (_, i) => String(byNumber.get(i + 1)?.yards ?? "")),
    skinsOn: base?.skins_on ?? true,
    closestToPinOn: base?.closest_to_pin_on ?? true,
    snakeOn: base?.snake_on ?? true,
    nassauOn: base?.nassau_on ?? false,
    holesPlayed: base?.holes_played ?? "all",
    startHole: base?.start_hole ?? 1,
    beerPuttOn: base?.beer_putt_on ?? true,
  };

  let initial: EventFormValues;
  if (!startNew && base) {
    initial = {
      ...course,
      eventId: base.id,
      kind: base.kind,
      playDate: base.play_date,
      firstTee: base.first_tee?.slice(0, 5) ?? "",
      joinCode: (await loadJoinCode(base.id)) ?? "",
    };
  } else {
    await io(); // read today's date on every visit
    // Today on the West Coast (the server's own clock is on UTC). "en-CA" writes dates as 2026-12-27.
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
    initial = { ...course, eventId: null, kind: "regular", playDate: date, firstTee: "", joinCode: "", holesPlayed: "all", startHole: 1 };
  }

  // Course search (GolfCourseAPI): on once its key is on Vercel. Courses picked before are free to list.
  const ready = courseSearchReady();
  const courseSearch = { ready, recent: ready ? await recentCourses() : [] };

  const copyFrom =
    startNew && current && current.roster.length > 0
      ? { eventId: current.event.id, count: current.roster.length, label: `${roundTitle(current.event)}, ${current.event.course_name}` }
      : null;

  return (
    <>
      {startNew ? (
        <>
          <PageTitle
            title="New round"
            caption="Pick the course and round code. Players and side games come next. Anyone in the group can start a round."
            aside={current ? <ButtonLink href="/settings" variant="quiet">Cancel</ButtonLink> : undefined}
          />
          <RoundSteps current={1} />
          {current && current.event.status === "live" && (
            <Card>
              <p className="caption text-ink-muted">
                {roundTitle(current.event)} is still in progress. A new round is separate: that one stays on for
                everyone in it, and this phone moves to the new one.
              </p>
            </Card>
          )}
        </>
      ) : (
        <PageTitle
          title="Round and course"
          caption={current ? `${roundTitle(current.event)}. Changes show on everyone's phone.` : undefined}
          aside={<ButtonLink href="/settings" variant="quiet">Done</ButtonLink>}
        />
      )}
      <EventForm key={initial.eventId ?? "new"} initial={initial} copyFrom={copyFrom} courseSearch={courseSearch} />
    </>
  );
}

"use client";

import { useState, useTransition, type KeyboardEvent } from "react";
import { Button } from "../components/ui/button";
import type { CourseHit, TeeChoice, TeeFill } from "@/lib/course-data";
import { findCourses, pickCourse } from "./course-actions";

// "Find your course" at the top of the Course card: search by name, pick the course, then the
// tees, and the course, tees, rating, slope and all 18 holes fill in below. Everything stays
// editable. Courses the group has picked before are listed first and cost no lookup.
// It sits inside the Setup form, so it uses buttons, not a form of its own.

type Picked = { name: string; place: string; tees: TeeChoice[] };

export function CoursePicker({
  ready,
  recent,
  onFill,
}: {
  ready: boolean;
  recent: CourseHit[];
  onFill: (fill: TeeFill) => void;
}) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<CourseHit[] | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!ready) {
    return (
      <p className="caption mb-4 rounded-control border border-line px-3 py-2 text-ink-muted">
        Course search isn&apos;t switched on yet, so type the course in below.
      </p>
    );
  }

  function search() {
    setProblem(null);
    start(async () => {
      const res = await findCourses(query);
      if (!res.ok) return setProblem(res.reason);
      setHits(res.courses);
      if (res.courses.length === 0) setProblem("No courses by that name. Try part of the name, like \"Langdon\".");
    });
  }

  function open(hit: CourseHit) {
    setProblem(null);
    start(async () => {
      const res = await pickCourse(hit.id);
      if (!res.ok) return setProblem(res.reason);
      setPicked({ name: res.name, place: res.place, tees: res.tees });
      setChosen(null);
    });
  }

  function choose(t: TeeChoice) {
    if (!t.fill) return;
    setChosen(t.key);
    onFill(t.fill);
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    // Enter searches instead of sending the whole Setup form.
    if (e.key === "Enter") {
      e.preventDefault();
      search();
    }
  }

  const list = hits ?? (query ? null : recent);

  return (
    <div className="mb-4 flex flex-col gap-3 border-b border-line pb-4">
      {picked ? (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col">
              <span className="heading">{picked.name}</span>
              {picked.place && <span className="caption text-ink-muted">{picked.place}</span>}
            </div>
            <Button variant="quiet" onClick={() => setPicked(null)}>
              Change course
            </Button>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="label text-ink-muted">{chosen ? "Your tees" : "Pick your tees"}</span>
            {chosen && (
              <Button variant="quiet" onClick={() => setChosen(null)}>
                Change tees
              </Button>
            )}
          </div>
          {(["Men's", "Women's"] as const).map((g) => {
            // Once tees are picked, only they stay in view.
            const tees = picked.tees.filter((t) => t.gender === g && (!chosen || t.key === chosen));
            if (tees.length === 0) return null;
            return (
              <div key={g} className="flex flex-col gap-2">
                {!chosen && <span className="caption text-ink-muted">{g} tees</span>}
                {tees.map((t) => {
                  const on = chosen === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => choose(t)}
                      disabled={!t.fill}
                      aria-pressed={on}
                      className={`flex min-h-tap flex-col items-start gap-1 rounded-control border px-3 py-2 text-left ${
                        on ? "border-accent-line border-accent bg-surface-sunken" : "border-line bg-surface-sunken"
                      } ${t.fill ? "" : "text-ink-muted"}`}
                    >
                      <span className="flex w-full items-center justify-between gap-2">
                        <span className="body font-bold">{t.name}</span>
                        {on && <span className="caption font-bold text-go">✓ Filled in</span>}
                      </span>
                      {t.detail && <span className="caption text-ink-muted">{t.detail}</span>}
                      {t.note && <span className="caption text-ink-muted">{t.note}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
          <p className="caption text-ink-muted">
            {chosen
              ? "Filled in below from the course's scorecard. Check it against the card at the course."
              : "Rating and slope are for the whole round from those tees."}
          </p>
        </>
      ) : (
        <>
          <div className="flex items-end gap-2">
            <label className="flex flex-1 flex-col gap-1" htmlFor="course-search">
              <span className="label text-ink-muted">Find your course</span>
              <input
                id="course-search"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                placeholder="Course name"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHits(null);
                }}
                onKeyDown={onKey}
                className="min-h-tap w-full rounded-control border border-line-strong bg-surface-sunken px-3 body"
              />
            </label>
            <Button onClick={search} disabled={pending}>
              {pending ? "Searching…" : "Search"}
            </Button>
          </div>
          {problem && <p className="caption text-danger">✕ {problem}</p>}
          {list && list.length > 0 && (
            <div className="flex flex-col gap-2">
              {!hits && <span className="caption text-ink-muted">Played before</span>}
              {list.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => open(h)}
                  disabled={pending}
                  className="flex min-h-tap items-center justify-between gap-3 rounded-control border border-line bg-surface-sunken px-3 py-2 text-left"
                >
                  <span className="flex flex-col">
                    <span className="body font-bold">{h.name}</span>
                    {h.place && <span className="caption text-ink-muted">{h.place}</span>}
                  </span>
                  <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-accent-ink" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {picked && problem && <p className="caption text-danger">✕ {problem}</p>}
    </div>
  );
}

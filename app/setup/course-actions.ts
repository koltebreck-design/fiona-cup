"use server";

import { loadCourse, searchCourses } from "@/lib/course-api";
import { cleanCourseQuery, courseLabel, placeLabel, teeChoices, type CourseHit, type TeeChoice } from "@/lib/course-data";

// The course picker on "Round and course" (app/setup/course-picker.tsx). Reading only: the
// round itself is still saved by saveEvent when the form is sent.

export type FindResult = { ok: true; courses: CourseHit[] } | { ok: false; reason: string };
export type PickResult = { ok: true; name: string; place: string; tees: TeeChoice[] } | { ok: false; reason: string };

export async function findCourses(query: string): Promise<FindResult> {
  const q = cleanCourseQuery(String(query ?? ""));
  if (!q) return { ok: false, reason: "Type at least 3 letters of the course name." };
  const found = await searchCourses(q);
  if (!found.ok) return found;
  return { ok: true, courses: found.value };
}

export async function pickCourse(id: string): Promise<PickResult> {
  const found = await loadCourse(String(id ?? "").toLowerCase());
  if (!found.ok) return found;
  const tees = teeChoices(found.value);
  if (tees.length === 0) return { ok: false, reason: "No tees are listed for that course. Type it in below." };
  return { ok: true, name: courseLabel(found.value), place: placeLabel(found.value.location), tees };
}

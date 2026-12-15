import "server-only";
import { supabaseServer } from "./supabase/server";
import {
  courseHit,
  courseLabel,
  placeLabel,
  type ApiCourse,
  type ApiCourseSummary,
  type CourseHit,
} from "./course-data";

// Course lookups on GolfCourseAPI (golfcourseapi.com). The key is the GOLF_COURSE_API_KEY
// setting on Vercel and never leaves the server. Every course someone picks is kept in the
// `courses` table, so the next round there loads instantly and doesn't use up a lookup
// (the free plan allows 35 a day). Saving there is best-effort: if it fails, the lookup
// still works.

const API = "https://api.golfcourseapi.com/v1";
/** After this long a kept course is looked up again, in case its ratings changed. */
const KEEP_DAYS = 180;

export type CourseApiResult<T> = { ok: true; value: T } | { ok: false; reason: string };

function apiKey(): string | null {
  return process.env.GOLF_COURSE_API_KEY?.trim() || null;
}

/** True when course search is set up (the key is on Vercel). */
export function courseSearchReady(): boolean {
  return apiKey() !== null;
}

async function get<T>(path: string): Promise<CourseApiResult<T>> {
  const key = apiKey();
  if (!key) return { ok: false, reason: "Course search isn't set up yet. Type the course in below." };
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 429) return { ok: false, reason: "Course search is busy for today. Type the course in below." };
    if (res.status === 404) return { ok: false, reason: "That course wasn't found." };
    if (!res.ok) return { ok: false, reason: "Course search isn't answering. Type the course in below." };
    return { ok: true, value: (await res.json()) as T };
  } catch {
    return { ok: false, reason: "Course search isn't answering. Type the course in below." };
  }
}

/** Kept courses whose name matches, most recently used first. Empty if the table isn't there yet. */
async function keptMatches(query: string | null, limit: number): Promise<CourseHit[]> {
  try {
    let q = supabaseServer().from("courses").select("id, name, place").order("used_at", { ascending: false }).limit(limit);
    if (query) q = q.ilike("name", `%${query.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
    const { data } = await q;
    return (data ?? []).map((r) => ({ id: r.id, name: r.name, place: r.place }));
  } catch {
    return [];
  }
}

/** Courses the group has picked before, newest first: free to show, no lookup used. */
export function recentCourses(): Promise<CourseHit[]> {
  return keptMatches(null, 5);
}

/** Courses matching a name: the ones kept here first, then GolfCourseAPI's matches. */
export async function searchCourses(query: string): Promise<CourseApiResult<CourseHit[]>> {
  const [kept, found] = await Promise.all([
    keptMatches(query, 5),
    get<{ courses?: ApiCourseSummary[] }>(`/search?search_query=${encodeURIComponent(query)}`),
  ]);
  if (!found.ok) return kept.length ? { ok: true, value: kept } : found;
  const hits = [...kept];
  for (const c of found.value.courses ?? []) {
    if (c?.id && !hits.some((h) => h.id === c.id)) hits.push(courseHit(c));
  }
  return { ok: true, value: hits.slice(0, 15) };
}

/** One course with all its tees: the kept copy if it's recent, otherwise a fresh lookup (then kept). */
export async function loadCourse(id: string): Promise<CourseApiResult<ApiCourse>> {
  if (!/^[0-9a-z]{8}$/.test(id)) return { ok: false, reason: "That course wasn't found." };
  const db = supabaseServer();
  try {
    const { data } = await db.from("courses").select("data, fetched_at").eq("id", id).maybeSingle();
    if (data && Date.now() - Date.parse(data.fetched_at) < KEEP_DAYS * 86_400_000) {
      await db.from("courses").update({ used_at: new Date().toISOString() }).eq("id", id);
      return { ok: true, value: data.data as ApiCourse };
    }
  } catch {
    // Not kept (or the table isn't there yet): look it up.
  }
  const found = await get<{ course?: ApiCourse } & ApiCourse>(`/courses/${id}`);
  if (!found.ok) return found;
  const course = found.value.course ?? found.value;
  if (!course?.id) return { ok: false, reason: "That course wasn't found." };
  try {
    const now = new Date().toISOString();
    await db.from("courses").upsert({
      id: course.id,
      name: courseLabel(course).slice(0, 200),
      place: placeLabel(course.location).slice(0, 200),
      data: course,
      fetched_at: now,
      used_at: now,
    });
  } catch {
    // Keeping it is a bonus; the round can still use it.
  }
  return { ok: true, value: course };
}

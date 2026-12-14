"use server";

import { refresh } from "next/cache";
import { requireAdmin, signInAdmin, signOutAdmin } from "@/lib/admin-session";
import { supabaseServer } from "@/lib/supabase/server";
import {
  coursePar,
  manualFromAverage,
  parseEventForm,
  parsePlayerForm,
  playerCourseHandicap,
  type Course,
  type FieldErrors,
} from "@/lib/setup-rules";

// Everything in this file runs on the server. Every action that changes data
// checks for the admin pass first, because anyone could call these directly.

export type ActionState = { ok: boolean; message?: string; errors?: FieldErrors; at?: number };

const fail = (message: string, errors?: FieldErrors): ActionState => ({ ok: false, message, errors, at: Date.now() });
const done = (message: string): ActionState => ({ ok: true, message, at: Date.now() });

// ---------- Admin code ----------

export async function unlockSetup(_prev: ActionState, form: FormData): Promise<ActionState> {
  const code = String(form.get("adminCode") ?? "").trim();
  if (!(await signInAdmin(code))) return fail("That admin code isn't right.");
  refresh();
  return done("Unlocked");
}

export async function lockSetup(): Promise<void> {
  await signOutAdmin();
  refresh();
}

// ---------- The round, course and holes ----------

export async function saveEvent(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseEventForm(form);
  if (!parsed.ok) return fail("Some details need fixing (marked below).", parsed.errors);
  const v = parsed.value;
  const par = coursePar(v.holes);
  const db = supabaseServer();
  const eventId = String(form.get("eventId") ?? "") || null; // empty = a new round
  const copyFrom = String(form.get("copyPlayersFrom") ?? "") || null;

  const fields = {
    kind: v.kind,
    year: v.year,
    play_date: v.playDate,
    first_tee: v.firstTee,
    course_name: v.courseName,
    tees: v.tees,
    course_rating: v.courseRating,
    slope: v.slope,
    par,
    skins_on: v.skinsOn,
    closest_to_pin_on: v.closestToPinOn,
    snake_on: v.snakeOn,
    nassau_on: v.nassauOn,
    beer_putt_on: v.beerPuttOn,
  };
  const saved = eventId
    ? await db.from("events").update(fields).eq("id", eventId).select("id").single()
    : await db.from("events").insert(fields).select("id").single();
  const event = saved.data;
  if (saved.error || !event) {
    if (saved.error?.message.includes("events_one_cup_per_year")) {
      return fail(`There's already a Fiona Cup in ${v.year}.`, {
        kind: `Make this a regular round, or edit the ${v.year} Fiona Cup.`,
      });
    }
    return fail(`Couldn't save the round (${saved.error?.message ?? "no reply"}).`);
  }

  const secrets = await db.from("event_secrets").upsert({ event_id: event.id, join_code: v.joinCode });
  if (secrets.error) return fail(`Couldn't save the round code (${secrets.error.message}).`);

  const holes = await db
    .from("holes")
    .upsert(
      v.holes.map((h) => ({ event_id: event.id, number: h.number, par: h.par, stroke_index: h.strokeIndex })),
      { onConflict: "event_id,number" },
    );
  if (holes.error) return fail(`Couldn't save the holes (${holes.error.message}).`);

  const course = { slope: v.slope, courseRating: v.courseRating, par };
  if (!eventId && copyFrom) {
    const copied = await copyPlayers(copyFrom, event.id, course);
    if (!copied.ok) return copied;
    refresh();
    return done(`Round created. ${copied.message}`);
  }

  // The course may have changed, so work out every player's course handicap again.
  const recalculated = await recalculateHandicaps(event.id, course);
  if (!recalculated.ok) return recalculated;

  refresh();
  return done(eventId ? (recalculated.message ?? "Saved.") : "Round created. Now add the players.");
}

/** Puts last round's players into a new round, in the same foursomes, with handicaps for the new course. */
async function copyPlayers(fromEventId: string, toEventId: string, course: Course): Promise<ActionState> {
  const db = supabaseServer();
  const { data, error } = await db.from("event_players").select("*").eq("event_id", fromEventId);
  if (error) return fail(`The round was created, but its players couldn't be copied (${error.message}).`);
  const rows = (data ?? []).map((p) => {
    const index = p.handicap_index === null ? null : Number(p.handicap_index);
    const manual = p.usual_score === null ? p.manual_course_handicap : manualFromAverage(p.usual_score, course.par);
    return {
      event_id: toEventId,
      player_id: p.player_id,
      foursome: p.foursome,
      handicap_index: index,
      usual_score: p.usual_score,
      manual_course_handicap: manual,
      course_handicap: playerCourseHandicap({ handicapIndex: index, manualCourseHandicap: manual }, course),
      nassau_team: p.nassau_team,
    };
  });
  if (rows.length === 0) return done("Now add the players.");
  const added = await db.from("event_players").insert(rows);
  if (added.error) return fail(`The round was created, but its players couldn't be copied (${added.error.message}).`);
  return done(`Copied ${rows.length} player${rows.length === 1 ? "" : "s"} from the last round.`);
}

async function recalculateHandicaps(eventId: string, course: Course): Promise<ActionState> {
  const db = supabaseServer();
  const { data: roster, error } = await db.from("event_players").select("*").eq("event_id", eventId);
  if (error) return fail(`Saved, but couldn't update handicaps (${error.message}).`);
  let changed = 0;
  for (const p of roster ?? []) {
    const manual = p.usual_score === null ? p.manual_course_handicap : manualFromAverage(p.usual_score, course.par);
    const courseHcp = playerCourseHandicap(
      { handicapIndex: p.handicap_index === null ? null : Number(p.handicap_index), manualCourseHandicap: manual },
      course,
    );
    if (courseHcp === p.course_handicap && manual === p.manual_course_handicap) continue;
    const upd = await db
      .from("event_players")
      .update({ course_handicap: courseHcp, manual_course_handicap: manual })
      .eq("event_id", eventId)
      .eq("player_id", p.player_id);
    if (upd.error) return fail(`Saved, but couldn't update handicaps (${upd.error.message}).`);
    changed++;
  }
  return done(changed > 0 ? `Saved. Updated ${changed} course handicap${changed === 1 ? "" : "s"}.` : "Saved.");
}

// ---------- Players ----------

async function loadCourse(eventId: string): Promise<Course | null> {
  const { data } = await supabaseServer().from("events").select("slope, course_rating, par").eq("id", eventId).maybeSingle();
  return data ? { slope: data.slope, courseRating: Number(data.course_rating), par: data.par } : null;
}

/** Turns database refusals into messages a person can act on. */
function playerError(message: string): ActionState {
  if (message.includes("already full")) return fail("That foursome already has 4 players.", { foursome: "Full: pick another foursome." });
  if (message.includes("players_name_key")) return fail("Someone already has that name.", { name: "Use a different name." });
  return fail(`Couldn't save the player (${message}).`);
}

export async function savePlayer(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const eventId = String(form.get("eventId") ?? "");
  const playerId = String(form.get("playerId") ?? "") || null; // empty = adding a new player
  const parsed = parsePlayerForm(form);
  if (!parsed.ok) return fail("Some details need fixing.", parsed.errors);
  const v = parsed.value;

  const course = await loadCourse(eventId);
  if (!course) return fail("Set up the round on the Setup screen first.");
  const db = supabaseServer();

  const manual = v.averageScore === null ? null : manualFromAverage(v.averageScore, course.par);
  const handicapFields = {
    foursome: v.foursome,
    handicap_index: v.handicapIndex,
    usual_score: v.averageScore,
    manual_course_handicap: manual,
    course_handicap: playerCourseHandicap({ handicapIndex: v.handicapIndex, manualCourseHandicap: manual }, course),
    nassau_team: v.nassauTeam,
  };

  if (playerId) {
    const renamed = await db.from("players").update({ name: v.name }).eq("id", playerId);
    if (renamed.error) return playerError(renamed.error.message);
    const upd = await db.from("event_players").update(handicapFields).eq("event_id", eventId).eq("player_id", playerId);
    if (upd.error) return playerError(upd.error.message);
    refresh();
    return done(`Saved ${v.name}.`);
  }

  // Adding: reuse the person from past years if the name matches, so the Hall of Shame stays linked.
  const { data: existing } = await db.from("players").select("id, name");
  let person = (existing ?? []).find((p) => p.name.toLowerCase() === v.name.toLowerCase());
  if (!person) {
    const created = await db.from("players").insert({ name: v.name }).select("id, name").single();
    if (created.error || !created.data) return playerError(created.error?.message ?? "no reply");
    person = created.data;
  }
  const added = await db.from("event_players").insert({ event_id: eventId, player_id: person.id, ...handicapFields });
  if (added.error) {
    if (added.error.message.includes("event_players_pkey")) return fail(`${person.name} is already in this round.`);
    return playerError(added.error.message);
  }
  refresh();
  return done(`Added ${person.name}.`);
}

export async function removePlayer(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const eventId = String(form.get("eventId") ?? "");
  const playerId = String(form.get("playerId") ?? "");
  const db = supabaseServer();
  const { count } = await db
    .from("scores")
    .select("player_id", { count: "exact", head: true })
    .eq("event_id", eventId)
    .eq("player_id", playerId);
  if ((count ?? 0) > 0) return fail("This player already has scores, so they can't be removed.");
  const del = await db.from("event_players").delete().eq("event_id", eventId).eq("player_id", playerId);
  if (del.error) return fail(`Couldn't remove the player (${del.error.message}).`);
  refresh();
  return done("Removed.");
}

// ---------- Test rounds ----------

/** Deletes every score and side game entry in a round and sets it back to "getting ready". */
export async function clearScores(eventId: string): Promise<ActionState> {
  await requireAdmin();
  const db = supabaseServer();
  for (const table of ["scores", "closest_to_pin", "beer_putts"] as const) {
    const del = await db.from(table).delete().eq("event_id", eventId);
    if (del.error) return fail(`Couldn't clear the scores (${del.error.message}).`);
  }
  const reset = await db.from("events").update({ status: "setup" }).eq("id", eventId);
  if (reset.error) return fail(`Scores cleared, but couldn't reset the round (${reset.error.message}).`);
  refresh();
  return done("All scores cleared. The round is back to getting ready.");
}

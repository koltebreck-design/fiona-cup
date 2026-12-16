"use server";

import { refresh } from "next/cache";
import { isAdmin, requireAdmin, signInAdmin, signOutAdmin } from "@/lib/admin-session";
import { boardData, loadEventById } from "@/lib/data/event";
import { carrierRecord, fionaCarriers, winnerRecord, winners } from "@/lib/results";
import { buildBoard } from "@/lib/standings";
import { forgetJoinedPlayer, saveJoinedPlayer } from "@/lib/player-session";
import { currentProfile, linkSignedInPlayer, signedInUserId } from "@/lib/profile-session";
import { canDeleteRound } from "@/lib/starter-pass";
import { rememberStartedHere, roundsStartedHere } from "@/lib/starter-session";
import { supabaseServer } from "@/lib/supabase/server";
import {
  coursePar,
  foursomeChoices,
  manualFromAverage,
  parseEventForm,
  parsePlayerForm,
  playerCourseHandicap,
  roundCourse,
  type Course,
  type FieldErrors,
} from "@/lib/setup-rules";

// Everything in this file runs on the server. Anyone with the app can set up rounds,
// players and finish a round, so the group can run it without the organizer.
// Wiping every score (clearScores) still needs the admin pass.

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
    holes_played: v.holesPlayed,
    start_hole: v.startHole,
  };
  const saved = eventId
    ? await db.from("events").update(fields).eq("id", eventId).select("id").single()
    : await db.from("events").insert({ ...fields, ...(await starterField()) }).select("id").single();
  const event = saved.data;
  if (saved.error || !event) {
    if (saved.error?.message.includes("events_one_cup_per_year")) {
      return fail(`There's already a Fiona Cup in ${v.year}.`, {
        kind: `Make this a regular round, or edit the ${v.year} Fiona Cup.`,
      });
    }
    return fail(`Couldn't save the round (${saved.error?.message ?? "no reply"}).`);
  }

  if (!eventId) {
    // The new round becomes this phone's current round (and this phone may delete it later).
    // Leaving any round it had joined; "Which one is you?" signs it into the new one.
    await rememberStartedHere(event.id);
    await forgetJoinedPlayer();
  }
  const secrets = await db.from("event_secrets").upsert({ event_id: event.id, join_code: v.joinCode });
  if (secrets.error) return fail(`Couldn't save the round code (${secrets.error.message}).`);

  const holes = await db
    .from("holes")
    .upsert(
      v.holes.map((h) => ({ event_id: event.id, number: h.number, par: h.par, stroke_index: h.strokeIndex, yards: h.yards ?? null })),
      { onConflict: "event_id,number" },
    );
  if (holes.error) return fail(`Couldn't save the holes (${holes.error.message}).`);

  const course = roundCourse({ slope: v.slope, courseRating: v.courseRating, par }, v.holesPlayed, v.holes);
  if (!eventId) {
    const copied = copyFrom ? await copyPlayers(copyFrom, event.id, course) : null;
    if (copied && !copied.ok) return copied;
    // Whoever starts the round while signed in is in it from the start, with their profile's name and index.
    const creator = await addCreator(event.id, course);
    refresh();
    return done(["Round created.", copied?.message, creator ?? (copied ? undefined : "Now add the players.")].filter(Boolean).join(" "));
  }

  // The course or the holes played may have changed, so work out every player's course handicap again.
  const recalculated = await recalculateHandicaps(event.id, course);
  if (!recalculated.ok) return recalculated;

  refresh();
  return done(recalculated.message ?? "Saved.");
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

/**
 * Puts the signed-in person who started a new round into it (the first foursome with room),
 * with their profile's name and handicap index, and links their profile to that player.
 * Does nothing when nobody is signed in or they're already in (copied from last round).
 * Returns a line for the message, or null.
 */
async function addCreator(eventId: string, course: Course): Promise<string | null> {
  const me = await currentProfile();
  const profile = me?.profile;
  if (!profile) return null;
  const outcome = await addProfileToRound(eventId, course, profile);
  return outcome === "added" ? `Added you (${profile.displayName}).` : null;
}

/** Someone with a profile, as far as adding them to a round goes. */
type Joiner = { id: string; displayName: string; handicapIndex: number | null; playerId: string | null };
type AddOutcome = "added" | "already in" | "full" | "name taken" | "error";

/**
 * Their name in rounds: the player their profile is linked to, else a player of the same
 * name nobody else has claimed (linked to them now, so their history follows), else a new one.
 * Null when that name already belongs to someone else's profile.
 */
async function playerForProfile(p: Joiner): Promise<string | null> {
  if (p.playerId) return p.playerId;
  const db = supabaseServer();
  const { data: same } = await db.from("players").select("id").ilike("name", p.displayName.replace(/[%_\\]/g, (c) => `\\${c}`)).maybeSingle();
  let playerId: string;
  if (same) {
    const { data: claimed } = await db.from("profiles").select("id").eq("player_id", same.id).maybeSingle();
    if (claimed) return null;
    playerId = same.id;
  } else {
    const created = await db.from("players").insert({ name: p.displayName }).select("id").single();
    if (created.error || !created.data) return null;
    playerId = created.data.id;
  }
  await db.from("profiles").update({ player_id: playerId, updated_at: new Date().toISOString() }).eq("id", p.id).is("player_id", null);
  return playerId;
}

/** Adds someone with a profile to the round, with their handicap index, in the first foursome with room. */
async function addProfileToRound(eventId: string, course: Course, p: Joiner): Promise<AddOutcome> {
  const playerId = await playerForProfile(p);
  if (!playerId) return "name taken";
  const db = supabaseServer();
  const { data: roster } = await db.from("event_players").select("player_id, foursome").eq("event_id", eventId);
  const places = (roster ?? []).map((r) => ({ playerId: r.player_id, foursome: r.foursome }));
  if (places.some((r) => r.playerId === playerId)) return "already in";
  const foursome = foursomeChoices(places, null).find((c) => !c.full)?.foursome;
  if (!foursome) return "full";
  const added = await db.from("event_players").insert({
    event_id: eventId,
    player_id: playerId,
    foursome,
    handicap_index: p.handicapIndex,
    usual_score: null,
    manual_course_handicap: null,
    course_handicap: playerCourseHandicap({ handicapIndex: p.handicapIndex, manualCourseHandicap: null }, course),
    nassau_team: null,
  });
  return added.error ? "error" : "added";
}

/** A list in words: "Al", "Al and Bea", "Al, Bea and Cy". */
function names(list: string[]): string {
  return list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

/**
 * Players screen, "Add friends": adds the friends you ticked to the round, each with their
 * name and handicap index from their profile. Only people on your own friends list.
 */
export async function addFriendsToRound(eventId: string, friendIds: string[]): Promise<ActionState> {
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) return fail("That round isn't in the app.");
  const me = await currentProfile();
  if (!me?.profile) return fail("Sign in on your profile to add friends.");
  const ids = [...new Set(friendIds)].filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (ids.length === 0) return fail("Tick at least one friend.");
  const course = await loadCourse(eventId);
  if (!course) return fail("Set up the round on the Setup screen first.");
  const db = supabaseServer();
  const { data: mine } = await db.from("friends").select("friend_id").eq("profile_id", me.profile.id).in("friend_id", ids);
  const allowed = new Set((mine ?? []).map((f) => f.friend_id));
  const { data: rows } = await db.from("profiles").select("id, display_name, handicap_index, player_id").in("id", [...allowed]);
  const added: string[] = [];
  const skipped: string[] = [];
  let full = false;
  for (const r of (rows ?? []).sort((a, b) => a.display_name.localeCompare(b.display_name))) {
    const outcome = await addProfileToRound(eventId, course, {
      id: r.id,
      displayName: r.display_name,
      handicapIndex: r.handicap_index === null ? null : Number(r.handicap_index),
      playerId: r.player_id,
    });
    if (outcome === "added") added.push(r.display_name);
    else if (outcome === "full") full = true;
    else if (outcome !== "already in") skipped.push(r.display_name);
  }
  refresh();
  const parts = [
    added.length > 0 ? `Added ${names(added)}.` : "",
    full ? "Some didn't fit: every foursome is full." : "",
    skipped.length > 0 ? `Couldn't add ${names(skipped)}: someone else in the app has that name. Add them by hand.` : "",
  ].filter(Boolean);
  if (added.length === 0) return fail(parts.join(" ") || "They're already in this round.");
  return done(parts.join(" "));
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
  const db = supabaseServer();
  const { data } = await db.from("events").select("slope, course_rating, par, holes_played").eq("id", eventId).maybeSingle();
  if (!data) return null;
  const base = { slope: data.slope, courseRating: Number(data.course_rating), par: data.par };
  if (data.holes_played === "all") return roundCourse(base, "all", []);
  const { data: holes } = await db.from("holes").select("number, par").eq("event_id", eventId);
  return roundCourse(base, data.holes_played, holes ?? []);
}

/** Turns database refusals into messages a person can act on. */
function playerError(message: string): ActionState {
  if (message.includes("already full")) return fail("That foursome already has 4 players.", { foursome: "Full: pick another foursome." });
  if (message.includes("players_name_key")) return fail("Someone already has that name.", { name: "Use a different name." });
  return fail(`Couldn't save the player (${message}).`);
}

export async function savePlayer(_prev: ActionState, form: FormData): Promise<ActionState> {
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
  // A finished Cup that is wiped no longer has a Fiona carrier.
  const event = await db.from("events").select("kind, year, status").eq("id", eventId).maybeSingle();
  if (event.data?.kind === "cup" && event.data.status === "final") {
    await db.from("fiona_carriers").delete().eq("year", event.data.year);
    await db.from("cup_winners").delete().eq("year", event.data.year);
  }
  const reset = await db.from("events").update({ status: "setup" }).eq("id", eventId);
  if (reset.error) return fail(`Scores cleared, but couldn't reset the round (${reset.error.message}).`);
  refresh();
  return done("All scores cleared. The round is back to getting ready.");
}

/** Who set up a new round, when they're signed in. Left out before the database knows the column. */
async function starterField(): Promise<{ created_by?: string }> {
  const userId = await signedInUserId();
  return userId ? { created_by: userId } : {};
}

// ---------- Deleting a round ----------

/**
 * Deletes a round that's getting ready or in progress, with all its players' entries, scores
 * and side games. Only whoever started it (or an admin) can. The app goes back to the
 * previous round. Names nobody else uses are removed too.
 */
export async function deleteRound(eventId: string): Promise<ActionState> {
  const db = supabaseServer();
  const { data: event } = await db.from("events").select("*").eq("id", eventId).maybeSingle();
  if (!event) return fail("Couldn't find this round. It may already be deleted.");
  const [admin, startedHere, userId] = await Promise.all([isAdmin(), roundsStartedHere(), signedInUserId()]);
  const check = canDeleteRound(
    { id: event.id, status: event.status, createdBy: event.created_by ?? null },
    { admin, startedHere, userId },
  );
  if (!check.ok) return fail(check.reason);

  const { data: entries } = await db.from("event_players").select("player_id").eq("event_id", eventId);
  const del = await db.from("events").delete().eq("id", eventId); // everything in the round goes with it
  if (del.error) return fail(`Couldn't delete the round (${del.error.message}).`);

  // Tidy up names that were only in this round and aren't anyone's profile.
  const ids = (entries ?? []).map((e) => e.player_id);
  if (ids.length > 0) {
    const [stillPlaying, claimed, fame, shame] = await Promise.all([
      db.from("event_players").select("player_id").in("player_id", ids),
      db.from("profiles").select("player_id").in("player_id", ids),
      db.from("cup_winners").select("player_id").in("player_id", ids),
      db.from("fiona_carriers").select("player_id").in("player_id", ids),
    ]);
    const keep = new Set(
      [stillPlaying, claimed, fame, shame].flatMap((r) => (r.data ?? []).map((row) => row.player_id)),
    );
    const orphans = ids.filter((id) => !keep.has(id));
    if (orphans.length > 0) await db.from("players").delete().in("id", orphans);
  }
  refresh();
  return done("Round deleted.");
}

// ---------- Finishing the round ----------

/** Locks the scores and puts up the results. In a Fiona Cup, the winner joins the Hall of Fame and Fiona's carrier the Hall of Shame. */
export async function finishRound(eventId: string): Promise<ActionState> {
  const loaded = await loadEventById(eventId);
  if (loaded.state !== "ready") return fail("Couldn't find this round. Reload Settings.");
  const { event } = loaded.data;
  if (event.status === "final") return done("This round is already finished.");
  const data = boardData(loaded.data);
  const board = buildBoard(data.holes, data.players, data.scores, data.isCup);
  if (!board.rows.some((r) => r.thru > 0)) return fail("Nobody has a score yet, so there's nothing to finish.");

  const db = supabaseServer();
  if (data.isCup) {
    const record = carrierRecord(event.year, fionaCarriers(board, true), event.course_name);
    if (!record) return fail("Fiona needs at least two players with scores.");
    const saved = await db.from("fiona_carriers").upsert(record, { onConflict: "year" });
    if (saved.error) return fail(`Couldn't add Fiona's carrier to the Hall of Shame (${saved.error.message}).`);
    const champ = winnerRecord(event.year, winners(board), event.course_name);
    if (champ) {
      const fame = await db.from("cup_winners").upsert(champ, { onConflict: "year" });
      if (fame.error) return fail(`Couldn't add the winner to the Hall of Fame (${fame.error.message}).`);
    }
  }
  const final = await db.from("events").update({ status: "final" }).eq("id", eventId);
  if (final.error) return fail(`Couldn't finish the round (${final.error.message}).`);
  refresh();
  return done("Round finished. Scores are locked and the results are up.");
}

/** Undo "finish": scores can be changed again, and a Cup's Hall of Fame and Shame lines come down until it's finished again. */
export async function reopenRound(eventId: string): Promise<ActionState> {
  const db = supabaseServer();
  const event = await db.from("events").select("kind, year, status").eq("id", eventId).maybeSingle();
  if (!event.data) return fail("Couldn't find this round. Reload Setup.");
  if (event.data.status !== "final") return done("This round isn't finished.");
  if (event.data.kind === "cup") {
    for (const table of ["fiona_carriers", "cup_winners"] as const) {
      const del = await db.from(table).delete().eq("year", event.data.year);
      if (del.error) return fail(`Couldn't update the Hall of Fame and Shame (${del.error.message}).`);
    }
  }
  const open = await db.from("events").update({ status: "live" }).eq("id", eventId);
  if (open.error) return fail(`Couldn't reopen the round (${open.error.message}).`);
  refresh();
  return done("Round reopened. Scores can be changed again.");
}

// ---------- Side games (their own step and screen) ----------

export type SideGameFlags = { skinsOn: boolean; closestToPinOn: boolean; snakeOn: boolean; nassauOn: boolean; beerPuttOn: boolean };

export async function saveSideGames(eventId: string, games: SideGameFlags): Promise<ActionState> {
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) return fail("That round isn't in the app.");
  const { data: round } = await supabaseServer().from("events").select("holes_played").eq("id", eventId).maybeSingle();
  // Nassau is front 9, back 9 and overall, so it needs all 18.
  if (round && round.holes_played !== "all") games = { ...games, nassauOn: false };
  const { error } = await supabaseServer()
    .from("events")
    .update({
      skins_on: games.skinsOn === true,
      closest_to_pin_on: games.closestToPinOn === true,
      snake_on: games.snakeOn === true,
      nassau_on: games.nassauOn === true,
      beer_putt_on: games.beerPuttOn === true,
    })
    .eq("id", eventId);
  if (error) return fail(`Couldn't save the side games (${error.message}).`);
  refresh();
  return done("Side games saved.");
}

/**
 * The last step of a new round: save the side games and, if the person starting it is
 * playing, sign this phone in as them (the same pass Join gives), so they go straight to
 * scoring without typing the round code. Anyone can see the code in Settings anyway.
 */
export async function startRound(eventId: string, games: SideGameFlags, playerId: string | null): Promise<ActionState> {
  const saved = await saveSideGames(eventId, games);
  if (!saved.ok || !playerId) return saved;
  const loaded = await loadEventById(eventId);
  if (loaded.state !== "ready" || loaded.data.event.status === "final") return fail("This round can't be started any more.");
  if (!loaded.data.roster.some((p) => p.playerId === playerId)) return fail("Pick your name from the list.");
  if (!(await saveJoinedPlayer({ eventId, playerId }))) return fail("Saved, but couldn't sign this phone in. Join with the round code instead.");
  await linkSignedInPlayer(playerId);
  return done("Round started.");
}

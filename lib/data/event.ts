import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { readBeerPutts, type BeerPuttRow } from "./beer-putts";
import { pickCurrentRound, roundForCode } from "@/lib/current-round";
import { joinedPlayer } from "@/lib/player-session";
import { signedInUserId } from "@/lib/profile-session";
import { roundsStartedHere } from "@/lib/starter-session";
import { holeCount, isHolesPlayed, roundHoles } from "@/lib/round-holes";

// Reads rounds from the database: this phone's current round (each phone has its own),
// or one round by its id.

type Tables = Database["public"]["Tables"];
export type EventRow = Tables["events"]["Row"];
export type HoleRow = Tables["holes"]["Row"];
export type ScoreRow = Tables["scores"]["Row"];
export type ClosestRow = Tables["closest_to_pin"]["Row"];

export type RosterPlayer = {
  playerId: string;
  name: string;
  foursome: number;
  handicapIndex: number | null;
  manualCourseHandicap: number | null;
  usualScore: number | null;
  courseHandicap: number;
  nassauTeam: "A" | "B" | null;
  hasScores: boolean;
};

/** A hole the round plays; `alloc_index` is where it falls for handicap strokes (lib/round-holes.ts). */
export type RoundHole = HoleRow & { alloc_index: number };

export type CurrentEvent = {
  event: EventRow;
  /** The holes the round plays (18 or 9), in play order from the starting hole. */
  holes: RoundHole[];
  /** All 18 holes of the course, in card order (Setup edits these). */
  allHoles: HoleRow[];
  roster: RosterPlayer[];
  scores: ScoreRow[];
  beerPutts: BeerPuttRow[];
  closestToPin: ClosestRow[];
};

export type LoadResult =
  | { state: "ready"; data: CurrentEvent }
  | { state: "empty" } // database works, no round set up yet
  | { state: "offline"; reason: string };

/**
 * This phone's current round (see lib/current-round.ts): the round it joined, started or
 * (signed in) played in. A phone with no rounds of its own sees the newest round.
 */
export async function loadCurrentEvent(): Promise<LoadResult> {
  let id: string | null = null;
  try {
    id = await currentRoundId();
  } catch {
    // fall back to the newest round
  }
  return loadEvent(id);
}

async function currentRoundId(): Promise<string | null> {
  const db = supabaseServer();
  const [joined, startedHere, userId] = await Promise.all([joinedPlayer(), roundsStartedHere(), signedInUserId()]);
  const ids = new Set<string>(startedHere);
  if (joined) ids.add(joined.eventId);
  if (userId) {
    const { data: me } = await db.from("profiles").select("player_id").eq("id", userId).maybeSingle();
    if (me?.player_id) {
      const { data: played } = await db.from("event_players").select("event_id").eq("player_id", me.player_id);
      for (const p of played ?? []) ids.add(p.event_id);
    }
  }
  if (ids.size === 0) return null;
  const { data: rounds } = await db.from("events").select("id, status, created_at").in("id", [...ids]);
  return pickCurrentRound(rounds ?? [], joined?.eventId ?? null);
}

/** The newest unfinished round whose code is this one, for Join. */
export async function findRoundByCode(code: string): Promise<string | null> {
  const db = supabaseServer();
  const { data: secrets } = await db.from("event_secrets").select("event_id").eq("join_code", code);
  const ids = (secrets ?? []).map((s) => s.event_id);
  if (ids.length === 0) return null;
  const { data: rounds } = await db.from("events").select("id, status, created_at").in("id", ids);
  return roundForCode(rounds ?? []);
}

/** One round by its id (Results for an older round). "empty" when there is no such round. */
export function loadEventById(id: string): Promise<LoadResult> {
  return loadEvent(id);
}

async function loadEvent(id: string | null): Promise<LoadResult> {
  let db;
  try {
    db = supabaseServer();
  } catch {
    return { state: "offline", reason: "Supabase isn't connected to this site yet." };
  }

  const { data: event, error } = id
    ? await db.from("events").select("*").eq("id", id).maybeSingle()
    : await db.from("events").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) return { state: "offline", reason: `Couldn't reach the database (${error.message}).` };
  if (!event) return { state: "empty" };
  // Before the holes-played migration has run, every round is 18 holes from hole 1.
  if (!isHolesPlayed(event.holes_played)) event.holes_played = "all";
  if (!Number.isInteger(event.start_hole)) event.start_hole = 1;

  const [holes, players, people, scored, beerPutts, closest] = await Promise.all([
    db.from("holes").select("*").eq("event_id", event.id).order("number"),
    db.from("event_players").select("*").eq("event_id", event.id),
    db.from("players").select("id, name"),
    db.from("scores").select("*").eq("event_id", event.id),
    readBeerPutts(db, event.id),
    db.from("closest_to_pin").select("*").eq("event_id", event.id),
  ]);
  const failed = holes.error ?? players.error ?? people.error ?? scored.error ?? closest.error;
  if (failed) return { state: "offline", reason: `Couldn't read the round (${failed.message}).` };
  if (!beerPutts) return { state: "offline", reason: "Couldn't read the Beer Putts." };

  const names = new Map((people.data ?? []).map((p) => [p.id, p.name]));

  const withScores = new Set((scored.data ?? []).map((s) => s.player_id));
  const roster: RosterPlayer[] = (players.data ?? [])
    .map((p) => ({
      playerId: p.player_id,
      name: names.get(p.player_id) ?? "?",
      foursome: p.foursome,
      handicapIndex: p.handicap_index === null ? null : Number(p.handicap_index),
      manualCourseHandicap: p.manual_course_handicap,
      usualScore: p.usual_score,
      courseHandicap: p.course_handicap,
      nassauTeam: p.nassau_team,
      hasScores: withScores.has(p.player_id),
    }))
    .sort((a, b) => a.foursome - b.foursome || a.name.localeCompare(b.name));

  return {
    state: "ready",
    data: {
      event: { ...event, course_rating: Number(event.course_rating) },
      holes: roundHoles(holes.data ?? [], event.holes_played, event.start_hole),
      allHoles: holes.data ?? [],
      roster,
      scores: scored.data ?? [],
      beerPutts,
      closestToPin: closest.data ?? [],
    },
  };
}

export type RoundSummary = Pick<EventRow, "id" | "kind" | "year" | "play_date" | "course_name" | "status">;

/** Every round, newest first, for the Results list. */
export async function loadRoundList(): Promise<{ ok: true; rounds: RoundSummary[] } | { ok: false; reason: string }> {
  let db;
  try {
    db = supabaseServer();
  } catch {
    return { ok: false, reason: "Supabase isn't connected to this site yet." };
  }
  const { data, error } = await db
    .from("events")
    .select("id, kind, year, play_date, course_name, status")
    .order("play_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) return { ok: false, reason: `Couldn't reach the database (${error.message}).` };
  return { ok: true, rounds: data ?? [] };
}

export async function loadJoinCode(eventId: string): Promise<string | null> {
  const { data } = await supabaseServer().from("event_secrets").select("join_code").eq("event_id", eventId).maybeSingle();
  return data?.join_code ?? null;
}

/** Display name for a round: "Fiona Cup 2026", or "Fiona Golf" for a regular round. */
export function roundTitle(event: Pick<EventRow, "kind" | "year">): string {
  return event.kind === "cup" ? `Fiona Cup ${event.year}` : "Fiona Golf";
}

/** What the live leaderboard needs from a loaded round. */
export function boardData({ event, holes, roster, scores, beerPutts, closestToPin }: CurrentEvent) {
  return {
    eventId: event.id,
    isCup: event.kind === "cup",
    holes: holes.map((h) => ({ number: h.number, par: h.par, strokeIndex: h.alloc_index, of: holeCount(event.holes_played) })),
    players: roster.map((p) => ({ id: p.playerId, name: p.name, courseHcp: p.courseHandicap, foursome: p.foursome, nassauTeam: p.nassauTeam })),
    scores: scores.map((s) => ({ playerId: s.player_id, holeNumber: s.hole_number, gross: s.gross, putts: s.putts, updatedAt: s.updated_at })),
    /** null when the Beer Putt side game is switched off. */
    beerPutts: event.beer_putt_on ? beerPutts : null,
    /** null when Closest to the Pin is switched off. */
    closest: event.closest_to_pin_on
      ? closestToPin.map((c) => ({ hole: c.hole_number, playerId: c.player_id, distance: c.distance }))
      : null,
    /** Which side games are on: their leaderboard tags show only then. */
    games: { skins: event.skins_on, closest: event.closest_to_pin_on, snake: event.snake_on, nassau: event.nassau_on && event.holes_played === "all" },
  };
}

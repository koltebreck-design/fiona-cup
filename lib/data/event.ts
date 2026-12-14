import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

// Reads the current Fiona Cup round (the latest year) from the database.

type Tables = Database["public"]["Tables"];
export type EventRow = Tables["events"]["Row"];
export type HoleRow = Tables["holes"]["Row"];

export type RosterPlayer = {
  playerId: string;
  name: string;
  foursome: 1 | 2;
  handicapIndex: number | null;
  manualCourseHandicap: number | null;
  usualScore: number | null;
  courseHandicap: number;
  nassauTeam: "A" | "B" | null;
  hasScores: boolean;
};

export type CurrentEvent = {
  event: EventRow;
  holes: HoleRow[];
  roster: RosterPlayer[];
};

export type LoadResult =
  | { state: "ready"; data: CurrentEvent }
  | { state: "empty" } // database works, no round set up yet
  | { state: "offline"; reason: string };

export async function loadCurrentEvent(): Promise<LoadResult> {
  let db;
  try {
    db = supabaseServer();
  } catch {
    return { state: "offline", reason: "Supabase isn't connected to this site yet." };
  }

  const { data: event, error } = await db
    .from("events")
    .select("*")
    .order("year", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return { state: "offline", reason: `Couldn't reach the database (${error.message}).` };
  if (!event) return { state: "empty" };

  const [holes, players, people, scored] = await Promise.all([
    db.from("holes").select("*").eq("event_id", event.id).order("number"),
    db.from("event_players").select("*").eq("event_id", event.id),
    db.from("players").select("id, name"),
    db.from("scores").select("player_id").eq("event_id", event.id),
  ]);
  const failed = holes.error ?? players.error ?? people.error ?? scored.error;
  if (failed) return { state: "offline", reason: `Couldn't read the round (${failed.message}).` };

  const names = new Map((people.data ?? []).map((p) => [p.id, p.name]));

  const withScores = new Set((scored.data ?? []).map((s) => s.player_id));
  const roster: RosterPlayer[] = (players.data ?? [])
    .map((p) => ({
      playerId: p.player_id,
      name: names.get(p.player_id) ?? "?",
      foursome: p.foursome as 1 | 2,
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
    data: { event: { ...event, course_rating: Number(event.course_rating) }, holes: holes.data ?? [], roster },
  };
}

export async function loadJoinCode(eventId: string): Promise<string | null> {
  const { data } = await supabaseServer().from("event_secrets").select("join_code").eq("event_id", eventId).maybeSingle();
  return data?.join_code ?? null;
}

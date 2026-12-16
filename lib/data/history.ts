import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { roundHistory, type HistoryRound } from "@/lib/history";

/** Every round the player was in, newest first (see lib/history.ts). */
export async function loadHistory(playerId: string): Promise<HistoryRound[]> {
  const db = supabaseServer();
  const { data: entries } = await db.from("event_players").select("event_id").eq("player_id", playerId);
  const ids = (entries ?? []).map((e) => e.event_id);
  if (ids.length === 0) return [];
  const [events, holes, scores, wins] = await Promise.all([
    db.from("events").select("id, kind, year, play_date, course_name, status, created_at, holes_played").in("id", ids),
    db.from("holes").select("event_id, number, par").in("event_id", ids),
    db.from("scores").select("event_id, hole_number, gross").eq("player_id", playerId).in("event_id", ids),
    db.from("cup_winners").select("year").eq("player_id", playerId),
  ]);
  return roundHistory(events.data ?? [], holes.data ?? [], scores.data ?? [], (wins.data ?? []).map((w) => w.year));
}

/** Names from past rounds that no profile has claimed yet, for "That's me". */
export async function unclaimedPlayers(): Promise<{ id: string; name: string }[]> {
  const db = supabaseServer();
  const [players, profiles] = await Promise.all([
    db.from("players").select("id, name").order("name"),
    db.from("profiles").select("player_id").not("player_id", "is", null),
  ]);
  const taken = new Set((profiles.data ?? []).map((p) => p.player_id));
  return (players.data ?? []).filter((p) => !taken.has(p.id));
}

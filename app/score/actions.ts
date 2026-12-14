"use server";

import { joinedPlayer } from "@/lib/player-session";
import { checkHoleScores, outsideFoursome } from "@/lib/score-rules";
import { supabaseServer } from "@/lib/supabase/server";

// Saves one hole for a foursome. Anyone could call this directly, so it checks the
// phone's player pass and only accepts scores for that player's own foursome.

export type SaveResult = { ok: true } | { ok: false; message: string };

export async function saveHole(input: unknown): Promise<SaveResult> {
  const me = await joinedPlayer();
  if (!me) return { ok: false, message: "This phone isn't signed in to the round any more. Join again, then save." };

  const checked = checkHoleScores(input);
  if (!checked.ok) return checked;
  const { eventId, holeNumber, entries } = checked.value;
  if (eventId !== me.eventId) return { ok: false, message: "This is a different round from the one you joined. Join again." };

  const db = supabaseServer();
  const [event, roster, names] = await Promise.all([
    db.from("events").select("status").eq("id", eventId).maybeSingle(),
    db.from("event_players").select("player_id, foursome").eq("event_id", eventId),
    db.from("players").select("id, name"),
  ]);
  if (event.error || roster.error || !event.data) {
    return { ok: false, message: "Couldn't reach the database. Check your signal and tap Save again." };
  }
  if (event.data.status === "final") return { ok: false, message: "This round is finished, so scores are locked." };

  const nameOf = new Map((names.data ?? []).map((p) => [p.id, p.name]));
  const players = (roster.data ?? []).map((p) => ({ playerId: p.player_id, foursome: p.foursome, name: nameOf.get(p.player_id) }));
  const mine = players.find((p) => p.playerId === me.playerId);
  if (!mine) return { ok: false, message: "You're no longer in this round. Ask the organizer." };
  const others = outsideFoursome(mine.foursome, entries.map((e) => e.playerId), players);
  if (others.length > 0) return { ok: false, message: `You can only score for your own foursome (not ${others.join(", ")}).` };

  const saved = await db.from("scores").upsert(
    entries.map((e) => ({ event_id: eventId, player_id: e.playerId, hole_number: holeNumber, gross: e.gross, putts: e.putts })),
    { onConflict: "event_id,player_id,hole_number" },
  );
  if (saved.error) {
    console.error("saveHole", saved.error.message);
    return { ok: false, message: "Not saved. Check your signal and tap Save again." };
  }

  // The first score of the day starts the round.
  if (event.data.status === "setup") await db.from("events").update({ status: "live" }).eq("id", eventId).eq("status", "setup");
  return { ok: true };
}

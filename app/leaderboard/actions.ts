"use server";

import { joinedPlayer } from "@/lib/player-session";
import { isMomentKey, isReactionId } from "@/lib/reactions";
import { supabaseServer } from "@/lib/supabase/server";

// Reactions on the Feed. Anyone who joined the round can react (scores are not changed).
// Tapping an emoji you already sent takes it back.

export type ReactResult = { ok: true; on: boolean } | { ok: false; message: string };

export async function toggleReaction(input: { eventId: unknown; momentKey: unknown; emoji: unknown }): Promise<ReactResult> {
  if (!isMomentKey(input.momentKey) || !isReactionId(input.emoji)) return { ok: false, message: "That reaction isn't one of ours." };
  const me = await joinedPlayer();
  if (!me) return { ok: false, message: "Join the round to react." };
  if (input.eventId !== me.eventId) return { ok: false, message: "This is a different round from the one you joined. Join again." };

  const db = supabaseServer();
  const inRound = await db.from("event_players").select("player_id").eq("event_id", me.eventId).eq("player_id", me.playerId).maybeSingle();
  if (inRound.error) return { ok: false, message: "Couldn't reach the database. Try again." };
  if (!inRound.data) return { ok: false, message: "You're no longer in this round." };

  const row = { event_id: me.eventId, moment_key: input.momentKey, player_id: me.playerId, emoji: input.emoji };
  const removed = await db
    .from("reactions")
    .delete()
    .match(row)
    .select("emoji");
  if (removed.error) return { ok: false, message: "Couldn't reach the database. Try again." };
  if ((removed.data ?? []).length > 0) return { ok: true, on: false };

  const added = await db.from("reactions").insert(row);
  if (added.error) return { ok: false, message: "Couldn't reach the database. Try again." };
  return { ok: true, on: true };
}

"use server";

import { playedNumbers } from "@/lib/round-holes";
import { madeFromPutts } from "@/lib/beer-bank";
import { joinedPlayer } from "@/lib/player-session";
import { randomInt } from "node:crypto";
import { checkHoleScores, outsideFoursome } from "@/lib/score-rules";
import { shuffle } from "@/lib/tee-order";
import { supabaseServer } from "@/lib/supabase/server";

// Saves scores and side games for a foursome. Anyone could call these directly, so
// each one checks the phone's player pass and only accepts entries for that player's
// own foursome.

export type SaveResult = { ok: true; id?: string } | { ok: false; message: string };

const NO_SIGNAL = "Not saved. Check your signal and tap Save again.";

type Scorer = {
  eventId: string;
  foursome: number;
  event: { status: string; closest_to_pin_on: boolean; beer_putt_on: boolean; holes_played: "all" | "front" | "back" };
  players: Array<{ playerId: string; foursome: number; name?: string }>;
};

/** Who is saving: their round, foursome and the round's switches. */
async function scorer(eventId: unknown): Promise<Scorer | string> {
  const me = await joinedPlayer();
  if (!me) return "This phone isn't signed in to the round any more. Join again, then save.";
  if (eventId !== me.eventId) return "This is a different round from the one you joined. Join again.";
  const db = supabaseServer();
  const [event, roster, names] = await Promise.all([
    db.from("events").select("status, closest_to_pin_on, beer_putt_on, holes_played").eq("id", me.eventId).maybeSingle(),
    db.from("event_players").select("player_id, foursome").eq("event_id", me.eventId),
    db.from("players").select("id, name"),
  ]);
  if (event.error || roster.error || !event.data) return "Couldn't reach the database. Check your signal and tap Save again.";
  if (event.data.status === "final") return "This round is finished, so scores are locked.";
  const nameOf = new Map((names.data ?? []).map((p) => [p.id, p.name]));
  const players = (roster.data ?? []).map((p) => ({ playerId: p.player_id, foursome: p.foursome, name: nameOf.get(p.player_id) }));
  const mine = players.find((p) => p.playerId === me.playerId);
  if (!mine) return "You're no longer in this round. Ask the organizer.";
  return { eventId: me.eventId, foursome: mine.foursome, event: event.data, players };
}

function notMine(s: Scorer, ids: string[]): string | null {
  const others = outsideFoursome(s.foursome, ids, s.players);
  return others.length > 0 ? `You can only enter your own foursome (not ${others.join(", ")}).` : null;
}

// ---------- Scores ----------

export async function saveHole(input: unknown): Promise<SaveResult> {
  const checked = checkHoleScores(input);
  if (!checked.ok) return checked;
  const { eventId, holeNumber, entries } = checked.value;
  const s = await scorer(eventId);
  if (typeof s === "string") return { ok: false, message: s };
  const wrong = notMine(s, entries.map((e) => e.playerId));
  if (wrong) return { ok: false, message: wrong };
  if (!playedNumbers(s.event.holes_played).includes(holeNumber)) {
    return { ok: false, message: `This round doesn't play hole ${holeNumber}.` };
  }

  const db = supabaseServer();
  const saved = await db.from("scores").upsert(
    entries.map((e) => ({ event_id: eventId, player_id: e.playerId, hole_number: holeNumber, gross: e.gross, putts: e.putts })),
    { onConflict: "event_id,player_id,hole_number" },
  );
  if (saved.error) {
    console.error("saveHole", saved.error.message);
    return { ok: false, message: NO_SIGNAL };
  }
  // Keep each Beer Putt's saved result in step with the putts just entered
  // (the screens work it out from the scorecard; this column is a copy of that).
  if (s.event.beer_putt_on) {
    for (const e of entries) {
      const made = madeFromPutts(e.putts) === true;
      await db.from("beer_putts").update({ made }).eq("event_id", eventId).eq("hole_number", holeNumber).eq("putter_id", e.playerId);
    }
  }
  // The first score of the day starts the round.
  if (s.event.status === "setup") await db.from("events").update({ status: "live" }).eq("id", eventId).eq("status", "setup");
  return { ok: true };
}

// ---------- Closest to the Pin ----------

/** Someone in your foursome is now closest on this par 3 (the marker moves to them). */
export async function saveClosest(input: { eventId: string; holeNumber: number; playerId: string; distance: string }): Promise<SaveResult> {
  const s = await scorer(input?.eventId);
  if (typeof s === "string") return { ok: false, message: s };
  if (!s.event.closest_to_pin_on) return { ok: false, message: "Closest to the Pin is switched off for this round." };
  const wrong = notMine(s, [input.playerId]);
  if (wrong) return { ok: false, message: wrong };
  const distance = String(input.distance ?? "").trim().slice(0, 20);

  const db = supabaseServer();
  const hole = await db.from("holes").select("par").eq("event_id", s.eventId).eq("number", input.holeNumber).maybeSingle();
  if (!hole.data || hole.data.par !== 3) return { ok: false, message: "Closest to the Pin is only on par 3s." };
  const saved = await db
    .from("closest_to_pin")
    .upsert({ event_id: s.eventId, hole_number: input.holeNumber, player_id: input.playerId, distance: distance || null }, { onConflict: "event_id,hole_number" });
  if (saved.error) {
    console.error("saveClosest", saved.error.message);
    return { ok: false, message: NO_SIGNAL };
  }
  return { ok: true };
}

// ---------- Beer Putt ----------

export async function addBeerPutt(input: {
  eventId: string;
  holeNumber: number;
  putterId: string;
  callerIds: string[];
}): Promise<SaveResult> {
  const s = await scorer(input?.eventId);
  if (typeof s === "string") return { ok: false, message: s };
  if (!s.event.beer_putt_on) return { ok: false, message: "Beer Putt is switched off for this round." };
  const callers = [...new Set(Array.isArray(input.callerIds) ? input.callerIds : [])].filter((c) => c !== input.putterId);
  if (typeof input.putterId !== "string" || callers.length === 0) return { ok: false, message: "Pick who is putting and who called it." };
  if (!Number.isInteger(input.holeNumber) || input.holeNumber < 1 || input.holeNumber > 18) return { ok: false, message: "Holes are 1 to 18." };
  const wrong = notMine(s, [input.putterId, ...callers]);
  if (wrong) return { ok: false, message: wrong };

  const db = supabaseServer();
  // Made or missed comes from the putter's putts on this hole, not from the phone.
  const score = await db
    .from("scores")
    .select("putts")
    .eq("event_id", s.eventId)
    .eq("hole_number", input.holeNumber)
    .eq("player_id", input.putterId)
    .maybeSingle();
  const made = madeFromPutts(score.data?.putts) === true;
  const putt = await db
    .from("beer_putts")
    .insert({ event_id: s.eventId, hole_number: input.holeNumber, putter_id: input.putterId, made })
    .select("id")
    .single();
  if (putt.error || !putt.data) return { ok: false, message: NO_SIGNAL };
  const added = await db.from("beer_putt_callers").insert(callers.map((caller_id) => ({ beer_putt_id: putt.data.id, caller_id })));
  if (added.error) {
    await db.from("beer_putts").delete().eq("id", putt.data.id); // don't keep a Beer Putt with no callers
    return { ok: false, message: NO_SIGNAL };
  }
  return { ok: true, id: putt.data.id };
}

export async function removeBeerPutt(input: { eventId: string; id: string }): Promise<SaveResult> {
  const s = await scorer(input?.eventId);
  if (typeof s === "string") return { ok: false, message: s };
  const db = supabaseServer();
  const putt = await db.from("beer_putts").select("putter_id").eq("id", input.id).eq("event_id", s.eventId).maybeSingle();
  if (!putt.data) return { ok: true }; // already gone
  const wrong = notMine(s, [putt.data.putter_id]);
  if (wrong) return { ok: false, message: wrong };
  const del = await db.from("beer_putts").delete().eq("id", input.id);
  return del.error ? { ok: false, message: NO_SIGNAL } : { ok: true };
}

// ---------- Tee order ----------

export type SpinResult = { ok: true; order: string[] } | { ok: false; message: string };

/** Picks a fair random teeing order for this phone's foursome and saves it for the whole group. */
export async function spinTeeOrder(input: { eventId: unknown }): Promise<SpinResult> {
  const s = await scorer(input.eventId);
  if (typeof s === "string") return { ok: false, message: s };
  const group = s.players.filter((p) => p.foursome === s.foursome).map((p) => p.playerId);
  if (group.length < 2) return { ok: false, message: "Your foursome needs at least two players to spin." };
  // The server picks the order (so nobody can fix the spin); the phone only animates it.
  const order = shuffle(group, (n) => randomInt(n));
  const saved = await supabaseServer()
    .from("tee_orders")
    .upsert({ event_id: s.eventId, foursome: s.foursome, player_ids: order, updated_at: new Date().toISOString() });
  if (saved.error) return { ok: false, message: NO_SIGNAL.replace("Save", "Spin") };
  return { ok: true, order };
}

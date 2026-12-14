import type { SupabaseClient } from "@supabase/supabase-js";
import type { BeerPuttCall } from "@/lib/beer-bank";

export type BeerPuttRow = BeerPuttCall & { id: string; holeNumber: number; createdAt: string };
import type { Database } from "@/lib/supabase/database.types";

/** Reads a round's Beer Putts with their callers. Works with the server or the phone connection. */
export async function readBeerPutts(db: SupabaseClient<Database>, eventId: string): Promise<BeerPuttRow[] | null> {
  const putts = await db.from("beer_putts").select("id, hole_number, putter_id, made, created_at").eq("event_id", eventId).order("created_at");
  if (putts.error) return null;
  const ids = (putts.data ?? []).map((p) => p.id);
  if (ids.length === 0) return [];
  const callers = await db.from("beer_putt_callers").select("beer_putt_id, caller_id").in("beer_putt_id", ids);
  if (callers.error) return null;
  return (putts.data ?? []).map((p) => ({
    id: p.id,
    holeNumber: p.hole_number,
    createdAt: p.created_at,
    putterId: p.putter_id,
    made: p.made,
    callerIds: (callers.data ?? []).filter((c) => c.beer_putt_id === p.id).map((c) => c.caller_id),
  }));
}

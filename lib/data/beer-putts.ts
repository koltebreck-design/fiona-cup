import type { SupabaseClient } from "@supabase/supabase-js";
import type { BeerPuttCall } from "@/lib/beer-bank";
import type { Database } from "@/lib/supabase/database.types";

/** Reads a round's Beer Putts with their callers. Works with the server or the phone connection. */
export async function readBeerPutts(db: SupabaseClient<Database>, eventId: string): Promise<BeerPuttCall[] | null> {
  const putts = await db.from("beer_putts").select("id, putter_id, made").eq("event_id", eventId);
  if (putts.error) return null;
  const ids = (putts.data ?? []).map((p) => p.id);
  if (ids.length === 0) return [];
  const callers = await db.from("beer_putt_callers").select("beer_putt_id, caller_id").in("beer_putt_id", ids);
  if (callers.error) return null;
  return (putts.data ?? []).map((p) => ({
    putterId: p.putter_id,
    made: p.made,
    callerIds: (callers.data ?? []).filter((c) => c.beer_putt_id === p.id).map((c) => c.caller_id),
  }));
}

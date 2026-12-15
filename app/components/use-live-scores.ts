"use client";

import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { supabasePublicKey, supabaseUrl } from "@/lib/supabase/env";
import { readBeerPutts, type BeerPuttRow } from "@/lib/data/beer-putts";
import type { BoardScore } from "@/lib/standings";

export type LiveState = "live" | "connecting" | "offline";
export type ClosestMark = { hole: number; playerId: string | null; distance: string | null };

/**
 * The round's scores (plus Beer Putts and Closest to the Pin, when those games are on), kept up to date:
 * Supabase Realtime pings this phone when anything is saved, and the phone reads it
 * again. If the connection drops, it checks every 30 seconds and whenever the phone wakes up.
 */
export function useLiveScores(
  eventId: string,
  initial: BoardScore[],
  initialBeerPutts: BeerPuttRow[] | null,
  initialClosest: ClosestMark[] | null = null,
): { scores: BoardScore[]; beerPutts: BeerPuttRow[] | null; closest: ClosestMark[] | null; state: LiveState } {
  const [scores, setScores] = useState(initial);
  const [beerPutts, setBeerPutts] = useState(initialBeerPutts);
  const [closest, setClosest] = useState(initialClosest);
  const followBeer = initialBeerPutts !== null;
  const followPins = initialClosest !== null;
  const [state, setState] = useState<LiveState>(() => (supabaseUrl() && supabasePublicKey() ? "connecting" : "offline"));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!supabaseUrl() || !supabasePublicKey()) return; // not connected: shows "offline"
    const db = supabaseBrowser();
    let stopped = false;

    async function reload() {
      const [{ data, error }, beer, pins] = await Promise.all([
        db.from("scores").select("player_id, hole_number, gross, putts, updated_at").eq("event_id", eventId),
        followBeer ? readBeerPutts(db, eventId) : Promise.resolve(null),
        followPins ? db.from("closest_to_pin").select("hole_number, player_id, distance").eq("event_id", eventId) : Promise.resolve(null),
      ]);
      if (stopped) return;
      if (!error && data) setScores(data.map((s) => ({ playerId: s.player_id, holeNumber: s.hole_number, gross: s.gross, putts: s.putts, updatedAt: s.updated_at })));
      if (beer) setBeerPutts(beer);
      if (pins && !pins.error && pins.data) setClosest(pins.data.map((c) => ({ hole: c.hole_number, playerId: c.player_id, distance: c.distance })));
    }
    // A saved hole changes up to 4 rows at once: wait a moment, then read once.
    function soon() {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(reload, 300);
    }

    let channel = db
      .channel(`round-${eventId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "scores", filter: `event_id=eq.${eventId}` }, soon);
    if (followBeer) {
      channel = channel
        .on("postgres_changes", { event: "*", schema: "public", table: "beer_putts", filter: `event_id=eq.${eventId}` }, soon)
        .on("postgres_changes", { event: "*", schema: "public", table: "beer_putt_callers" }, soon);
    }
    if (followPins) {
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table: "closest_to_pin", filter: `event_id=eq.${eventId}` }, soon);
    }
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        setState("live");
        soon(); // catch anything saved while connecting
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        setState("offline");
      }
    });

    const wake = () => document.visibilityState === "visible" && soon();
    document.addEventListener("visibilitychange", wake);
    const poll = setInterval(() => document.visibilityState === "visible" && soon(), 30_000);

    return () => {
      stopped = true;
      if (timer.current) clearTimeout(timer.current);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", wake);
      db.removeChannel(channel);
    };
  }, [eventId, followBeer, followPins]);

  return { scores, beerPutts, closest, state };
}

import { cookies } from "next/headers";
import { joinedPlayer } from "@/lib/player-session";
import { supabaseServer } from "@/lib/supabase/server";
import { PlayButton } from "./tab-bar";

// Where the big Play button in the menu goes: your scorecard while you're in a round that's
// still being played on this phone, otherwise "start a new round".
export async function PlayTarget() {
  await cookies(); // read on every visit
  return <PlayButton href={(await inPlay()) ? "/score" : "/setup?new=1"} />;
}

async function inPlay(): Promise<boolean> {
  const me = await joinedPlayer();
  if (!me) return false;
  try {
    const { data } = await supabaseServer().from("events").select("status").eq("id", me.eventId).maybeSingle();
    return !!data && data.status !== "final";
  } catch {
    return false;
  }
}

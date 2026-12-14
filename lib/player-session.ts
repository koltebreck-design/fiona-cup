import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { makePlayerPass, peekPlayerPass, readPlayerPass, PLAYER_PASS_DAYS, type PlayerPass } from "./player-pass";
import { supabaseServer } from "./supabase/server";

// Which player this phone scores for, saved after the Join screen. The pass is
// signed with the round code, so changing the code in Setup signs everyone out.

const COOKIE = "fiona_player";

async function signingKey(eventId: string): Promise<string | null> {
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return null;
  const { data } = await supabaseServer().from("event_secrets").select("join_code").eq("event_id", eventId).maybeSingle();
  return data ? `${data.join_code}:${secret}` : null;
}

/** The round and player this phone joined as, or null. */
export async function joinedPlayer(): Promise<PlayerPass | null> {
  const jar = await cookies();
  const pass = jar.get(COOKIE)?.value;
  const peek = peekPlayerPass(pass);
  if (!peek) return null;
  const key = await signingKey(peek.eventId);
  if (!key) return null;
  await io(); // the time is read fresh on every visit
  return readPlayerPass(pass, key, Date.now());
}

export async function saveJoinedPlayer(p: PlayerPass): Promise<boolean> {
  const key = await signingKey(p.eventId);
  if (!key) return false;
  const jar = await cookies();
  jar.set(COOKIE, makePlayerPass(p, key, Date.now()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PLAYER_PASS_DAYS * 24 * 60 * 60,
  });
  return true;
}

export async function forgetJoinedPlayer(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

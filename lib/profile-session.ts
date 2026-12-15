import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { makeProfilePass, readProfilePass, PROFILE_PASS_DAYS } from "./profile-pass";
import { isProfileColor, type ProfileColor } from "./profile-rules";
import { isPersonaKey, type PersonaKey } from "./personas";
import { supabaseServer } from "./supabase/server";
import { supabasePublicKey, supabaseUrl } from "./supabase/env";

// Who is signed in on this phone. Signing in (email code or link) saves a signed
// "profile pass" cookie for 90 days; Sign out deletes it.

const COOKIE = "fiona_profile";

function signingKey(): string | null {
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  return secret ? `profile:${secret}` : null;
}

/** A Supabase client for sending and checking sign-in emails. It never stores a session. */
export function authClient() {
  const url = supabaseUrl();
  const key = supabasePublicKey();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** The signed-in account id on this phone, or null. */
export async function signedInUserId(): Promise<string | null> {
  const key = signingKey();
  if (!key) return null;
  const jar = await cookies();
  const pass = jar.get(COOKIE)?.value;
  if (!pass) return null;
  await io(); // the time is read fresh on every visit
  return readProfilePass(pass, key, Date.now());
}

export async function saveSignedIn(userId: string): Promise<boolean> {
  const key = signingKey();
  if (!key) return false;
  const jar = await cookies();
  jar.set(COOKIE, makeProfilePass(userId, key, Date.now()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PROFILE_PASS_DAYS * 24 * 60 * 60,
  });
  return true;
}

export async function forgetSignedIn(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export type Profile = {
  id: string;
  displayName: string;
  nickname: string | null;
  handicapIndex: number | null;
  color: ProfileColor;
  photoUrl: string | null;
  playerId: string | null;
  persona: PersonaKey | null;
};

/** The public web address of a profile photo. */
export function photoUrl(path: string | null): string | null {
  const url = supabaseUrl();
  return path && url ? `${url}/storage/v1/object/public/avatars/${path}` : null;
}

/** The signed-in person's profile; null when signed out. `profile` is null until they fill it in. */
export async function currentProfile(): Promise<{ userId: string; profile: Profile | null } | null> {
  const userId = await signedInUserId();
  if (!userId) return null;
  const { data } = await supabaseServer().from("profiles").select("*").eq("id", userId).maybeSingle();
  if (!data) return { userId, profile: null };
  return {
    userId,
    profile: {
      id: data.id,
      displayName: data.display_name,
      nickname: data.nickname,
      handicapIndex: data.handicap_index === null ? null : Number(data.handicap_index),
      color: isProfileColor(data.color) ? data.color : "teal",
      photoUrl: photoUrl(data.photo_path),
      playerId: data.player_id,
      persona: isPersonaKey(data.persona) ? data.persona : null,
    },
  };
}

/**
 * Links the signed-in person to the player they just picked in a round (Join or "Which one
 * is you?"), the first time only, so their round history follows them. Never takes a
 * player another profile already has.
 */
export async function linkSignedInPlayer(playerId: string): Promise<void> {
  const userId = await signedInUserId();
  if (!userId) return;
  const db = supabaseServer();
  const { data: mine } = await db.from("profiles").select("player_id").eq("id", userId).maybeSingle();
  if (!mine || mine.player_id) return;
  const { data: taken } = await db.from("profiles").select("id").eq("player_id", playerId).maybeSingle();
  if (taken) return;
  await db.from("profiles").update({ player_id: playerId, updated_at: new Date().toISOString() }).eq("id", userId);
}

"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { supabaseServer } from "@/lib/supabase/server";
import { authClient, forgetSignedIn, linkSignedInPlayer, saveSignedIn, signedInUserId } from "@/lib/profile-session";
import { checkProfile, cleanCode, cleanEmail } from "@/lib/profile-rules";
import { isPersonaKey } from "@/lib/personas";

// Sign in with an email (a code or a link in it), the Profile form, the photo and Sign out.

export type Result = { ok: boolean; message?: string; errors?: Record<string, string> };

const OFFLINE = "Can't reach the database right now. Try again in a minute.";

async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Sends the sign-in email. It has a link and (once the email template shows it) a code. */
export async function sendSignInEmail(emailRaw: string): Promise<Result> {
  const email = cleanEmail(emailRaw);
  if (!email) return { ok: false, message: "That doesn't look like an email address." };
  const auth = authClient();
  if (!auth) return { ok: false, message: OFFLINE };
  const { error } = await auth.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: `${await siteOrigin()}/auth/confirm` },
  });
  if (error) {
    if (error.status === 429) return { ok: false, message: "Too many emails sent just now. Wait a few minutes and try again." };
    return { ok: false, message: "Couldn't send the email. Check the address and try again." };
  }
  return { ok: true };
}

async function finish(userId: string | undefined): Promise<Result> {
  if (!userId || !(await saveSignedIn(userId))) return { ok: false, message: "Couldn't sign in on this phone. Try again." };
  return { ok: true };
}

/** Checks the code typed from the email. */
export async function verifyCode(emailRaw: string, codeRaw: string): Promise<Result> {
  const email = cleanEmail(emailRaw);
  const token = cleanCode(codeRaw);
  if (!email || !token) return { ok: false, message: "Type the code from the email: numbers only." };
  const auth = authClient();
  if (!auth) return { ok: false, message: OFFLINE };
  let { data, error } = await auth.auth.verifyOtp({ email, token, type: "email" });
  if (error) ({ data, error } = await auth.auth.verifyOtp({ email, token, type: "signup" }));
  if (error) return { ok: false, message: "That code didn't work. It may have expired: send a new one." };
  return finish(data.user?.id);
}

/** The link in the email lands on /auth/confirm, which hands its token here. */
export async function verifyLink(tokenHash: string, type: string): Promise<Result> {
  const auth = authClient();
  if (!auth) return { ok: false, message: OFFLINE };
  const kind = type === "signup" ? "signup" : type === "magiclink" ? "magiclink" : "email";
  const { data, error } = await auth.auth.verifyOtp({ token_hash: String(tokenHash).slice(0, 200), type: kind });
  if (error) return { ok: false, message: "That link has expired or was already used. Send a new one." };
  return finish(data.user?.id);
}

/** Supabase's standard email link comes back with a sign-in token instead; check it the same way. */
export async function verifyAccessToken(accessToken: string): Promise<Result> {
  const auth = authClient();
  if (!auth) return { ok: false, message: OFFLINE };
  const { data, error } = await auth.auth.getUser(String(accessToken).slice(0, 4000));
  if (error) return { ok: false, message: "That link has expired or was already used. Send a new one." };
  return finish(data.user?.id);
}

export async function signOut(): Promise<void> {
  await forgetSignedIn();
  refresh();
}

export async function saveProfile(_prev: Result | null, form: FormData): Promise<Result> {
  const userId = await signedInUserId();
  if (!userId) return { ok: false, message: "You're signed out. Sign in again." };
  const checked = checkProfile({
    displayName: form.get("displayName"),
    nickname: form.get("nickname"),
    handicapIndex: form.get("handicapIndex"),
    color: form.get("color"),
  });
  if (!checked.ok) return { ok: false, message: "Check the boxes marked ✕.", errors: checked.errors };
  const v = checked.value;
  const { error } = await supabaseServer()
    .from("profiles")
    .upsert({
      id: userId,
      display_name: v.displayName,
      nickname: v.nickname,
      handicap_index: v.handicapIndex,
      color: v.color,
      updated_at: new Date().toISOString(),
    });
  if (error) return { ok: false, message: OFFLINE };
  refresh();
  return { ok: true, message: "Profile saved." };
}

const MAX_PHOTO = 1024 * 1024;

/** Saves the photo (already shrunk to a small square JPEG on the phone). */
export async function uploadPhoto(form: FormData): Promise<Result> {
  const userId = await signedInUserId();
  if (!userId) return { ok: false, message: "You're signed out. Sign in again." };
  const file = form.get("photo");
  if (!(file instanceof File) || file.type !== "image/jpeg" || file.size === 0 || file.size > MAX_PHOTO) {
    return { ok: false, message: "That photo didn't work. Try another one." };
  }
  const db = supabaseServer();
  const { data: profile } = await db.from("profiles").select("photo_path").eq("id", userId).maybeSingle();
  if (!profile) return { ok: false, message: "Save your name first, then add a photo." };
  const path = `${userId}/${Date.now()}.jpg`;
  const { error } = await db.storage.from("avatars").upload(path, file, { contentType: "image/jpeg", upsert: false });
  if (error) return { ok: false, message: "Couldn't save the photo. Try again." };
  await db.from("profiles").update({ photo_path: path, updated_at: new Date().toISOString() }).eq("id", userId);
  if (profile.photo_path) await db.storage.from("avatars").remove([profile.photo_path]);
  refresh();
  return { ok: true, message: "Photo saved." };
}

export async function removePhoto(): Promise<Result> {
  const userId = await signedInUserId();
  if (!userId) return { ok: false, message: "You're signed out. Sign in again." };
  const db = supabaseServer();
  const { data: profile } = await db.from("profiles").select("photo_path").eq("id", userId).maybeSingle();
  if (profile?.photo_path) {
    await db.from("profiles").update({ photo_path: null, updated_at: new Date().toISOString() }).eq("id", userId);
    await db.storage.from("avatars").remove([profile.photo_path]);
  }
  refresh();
  return { ok: true };
}

/** "That's me": link the profile to a name from past rounds, for the round history. */
export async function claimPlayer(playerId: string): Promise<Result> {
  if (!(await signedInUserId())) return { ok: false, message: "You're signed out. Sign in again." };
  await linkSignedInPlayer(String(playerId));
  refresh();
  return { ok: true };
}

export async function unlinkPlayer(): Promise<void> {
  const userId = await signedInUserId();
  if (!userId) return;
  await supabaseServer().from("profiles").update({ player_id: null, updated_at: new Date().toISOString() }).eq("id", userId);
  refresh();
}

/** Picks (or clears, with null) your persona. */
export async function savePersona(persona: string | null): Promise<Result> {
  const userId = await signedInUserId();
  if (!userId) return { ok: false, message: "You're signed out. Sign in again." };
  if (persona !== null && !isPersonaKey(persona)) return { ok: false, message: "Pick one of the personas." };
  const { error } = await supabaseServer()
    .from("profiles")
    .update({ persona, updated_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) return { ok: false, message: OFFLINE };
  refresh();
  return { ok: true, message: persona ? "Persona saved. It joins your next round with you." : "Persona cleared." };
}

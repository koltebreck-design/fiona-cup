"use server";

import { refresh } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { signedInUserId } from "@/lib/profile-session";

// Adding and removing friends. One tap, no approval: it only changes your own list.
// Runs on the server, after checking who is signed in on this phone.

export type FriendResult = { ok: boolean; message?: string };

const ID = /^[0-9a-f-]{36}$/i;

async function me(): Promise<string | FriendResult> {
  const userId = await signedInUserId();
  if (!userId) return { ok: false, message: "Sign in on your profile to add friends." };
  const { data } = await supabaseServer().from("profiles").select("id").eq("id", userId).maybeSingle();
  if (!data) return { ok: false, message: "Set up your profile first, then add friends." };
  return userId;
}

export async function addFriend(friendId: string): Promise<FriendResult> {
  if (!ID.test(friendId)) return { ok: false, message: "That person isn't in the app." };
  const mine = await me();
  if (typeof mine !== "string") return mine;
  if (mine === friendId) return { ok: false, message: "That's you." };
  const { error } = await supabaseServer()
    .from("friends")
    .upsert({ profile_id: mine, friend_id: friendId }, { onConflict: "profile_id,friend_id", ignoreDuplicates: true });
  if (error) return { ok: false, message: `Couldn't add them (${error.message}).` };
  refresh();
  return { ok: true };
}

export async function removeFriend(friendId: string): Promise<FriendResult> {
  if (!ID.test(friendId)) return { ok: false, message: "That person isn't in the app." };
  const mine = await me();
  if (typeof mine !== "string") return mine;
  const { error } = await supabaseServer().from("friends").delete().eq("profile_id", mine).eq("friend_id", friendId);
  if (error) return { ok: false, message: `Couldn't remove them (${error.message}).` };
  refresh();
  return { ok: true };
}

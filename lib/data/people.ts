import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { photoUrl } from "@/lib/profile-session";
import { isProfileColor } from "@/lib/profile-rules";
import { isPersonaKey } from "@/lib/personas";
import { byName, type Person } from "@/lib/people";
import type { Database } from "@/lib/supabase/database.types";

// Reads for People: the directory, friends lists and one person's public profile.

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export function toPerson(row: ProfileRow): Person {
  return {
    id: row.id,
    displayName: row.display_name,
    nickname: row.nickname,
    handicapIndex: row.handicap_index === null ? null : Number(row.handicap_index),
    color: isProfileColor(row.color) ? row.color : "teal",
    photoUrl: photoUrl(row.photo_path),
    persona: isPersonaKey(row.persona) ? row.persona : null,
    playerId: row.player_id,
  };
}

/** Everyone with a profile, A to Z. */
export async function loadPeople(): Promise<Person[]> {
  const { data } = await supabaseServer().from("profiles").select("*");
  return (data ?? []).map(toPerson).sort(byName);
}

/** One person, or null if there's no such profile. */
export async function loadPerson(id: string): Promise<Person | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabaseServer().from("profiles").select("*").eq("id", id).maybeSingle();
  return data ? toPerson(data) : null;
}

/** The ids of everyone this person has added as a friend. Empty before the friends table exists. */
export async function loadFriendIds(profileId: string): Promise<string[]> {
  const { data } = await supabaseServer().from("friends").select("friend_id").eq("profile_id", profileId);
  return (data ?? []).map((f) => f.friend_id);
}

/** This person's friends, A to Z. */
export async function loadFriends(profileId: string): Promise<Person[]> {
  const ids = await loadFriendIds(profileId);
  if (ids.length === 0) return [];
  const { data } = await supabaseServer().from("profiles").select("*").in("id", ids);
  return (data ?? []).map(toPerson).sort(byName);
}

/** The Cup years they won and the years they carried Fiona: lines written by a finished Cup
 * for their round player, and past years the admin linked to their profile in the Hall. */
export async function loadRecords(person: { id: string; playerId: string | null }): Promise<{ cupWins: number[]; fionaYears: number[] }> {
  const db = supabaseServer();
  const who = person.playerId ? `player_id.eq.${person.playerId},profile_id.eq.${person.id}` : `profile_id.eq.${person.id}`;
  const [wins, fiona] = await Promise.all([
    db.from("cup_winners").select("year").or(who),
    db.from("fiona_carriers").select("year").or(who),
  ]);
  return { cupWins: (wins.data ?? []).map((w) => w.year), fionaYears: (fiona.data ?? []).map((f) => f.year) };
}

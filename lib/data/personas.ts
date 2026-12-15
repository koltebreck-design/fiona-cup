import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { photoUrl } from "@/lib/profile-session";
import { isPersonaKey, type PersonaKey } from "@/lib/personas";
import { isProfileColor, type ProfileColor } from "@/lib/profile-rules";

export type RoundPersona = {
  playerId: string;
  persona: PersonaKey;
  displayName: string;
  color: ProfileColor;
  photoUrl: string | null;
};

/** The personas of the players in a round, from their linked profiles. */
export async function loadRoundPersonas(playerIds: string[]): Promise<RoundPersona[]> {
  if (playerIds.length === 0) return [];
  const { data, error } = await supabaseServer()
    .from("profiles")
    .select("player_id, persona, display_name, color, photo_path")
    .in("player_id", playerIds)
    .not("persona", "is", null);
  if (error || !data) return []; // e.g. before the persona column exists
  return data.flatMap((p) =>
    p.player_id && isPersonaKey(p.persona)
      ? [{
          playerId: p.player_id,
          persona: p.persona,
          displayName: p.display_name,
          color: isProfileColor(p.color) ? p.color : "teal",
          photoUrl: photoUrl(p.photo_path),
        }]
      : [],
  );
}

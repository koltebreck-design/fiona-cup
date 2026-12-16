"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/admin-session";
import { parseCarrierForm, type CarrierFormErrors } from "@/lib/results";
import { supabaseServer } from "@/lib/supabase/server";

// Admin only: add the Cup winners and Fiona carriers from before the app, or take a line down.
// A finished Fiona Cup adds its own lines (see finishRound in app/setup/actions.ts).

export type Hall = "fame" | "shame";
export type HallState = { ok: boolean; message?: string; errors?: CarrierFormErrors; at?: number };

const TABLE = { fame: "cup_winners", shame: "fiona_carriers" } as const;
const hallOf = (v: unknown): Hall => (v === "fame" ? "fame" : "shame");

export async function addCarrier(_prev: HallState, form: FormData): Promise<HallState> {
  await requireAdmin();
  const hall = hallOf(form.get("hall"));
  const parsed = parseCarrierForm({
    year: String(form.get("year") ?? ""),
    name: String(form.get("name") ?? ""),
    netToPar: String(form.get("netToPar") ?? ""),
    note: String(form.get("note") ?? ""),
  });
  if (!parsed.ok) return { ok: false, message: "Check the fields marked ✕.", errors: parsed.errors, at: Date.now() };
  const saved = await supabaseServer().from(TABLE[hall]).insert(parsed.value);
  if (saved.error) {
    const taken = saved.error.code === "23505";
    return {
      ok: false,
      message: taken ? `${parsed.value.year} already has a name. Remove that line first.` : `Couldn't save (${saved.error.message}).`,
      at: Date.now(),
    };
  }
  refresh();
  return { ok: true, message: `${parsed.value.player_name} added for ${parsed.value.year}.`, at: Date.now() };
}

export async function removeCarrier(hall: Hall, year: number): Promise<HallState> {
  await requireAdmin();
  const del = await supabaseServer().from(TABLE[hallOf(hall)]).delete().eq("year", year);
  if (del.error) return { ok: false, message: `Couldn't remove it (${del.error.message}).` };
  refresh();
  return { ok: true, message: `${year} removed.` };
}

/** Admin: link a Hall year to the person's profile (or unlink it with null), so it counts on
 * their public profile. Past years only had a typed name, so the admin says who it was. */
export async function linkHallProfile(hall: Hall, year: number, profileId: string | null): Promise<HallState> {
  await requireAdmin();
  const db = supabaseServer();
  if (profileId) {
    const found = await db.from("profiles").select("id").eq("id", profileId).maybeSingle();
    if (!found.data) return { ok: false, message: "That profile isn't there any more." };
  }
  const saved = await db.from(TABLE[hallOf(hall)]).update({ profile_id: profileId }).eq("year", year);
  if (saved.error) return { ok: false, message: `Couldn't link it (${saved.error.message}).` };
  refresh();
  return { ok: true, message: profileId ? `${year} linked.` : `${year} unlinked.` };
}

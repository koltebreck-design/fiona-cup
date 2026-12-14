"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/admin-session";
import { parseCarrierForm, type CarrierFormErrors } from "@/lib/results";
import { supabaseServer } from "@/lib/supabase/server";

// Admin only: add the Fiona carriers from before the app, or take a line down.
// A finished Fiona Cup adds its own line (see finishRound in app/setup/actions.ts).

export type HallState = { ok: boolean; message?: string; errors?: CarrierFormErrors; at?: number };

export async function addCarrier(_prev: HallState, form: FormData): Promise<HallState> {
  await requireAdmin();
  const parsed = parseCarrierForm({
    year: String(form.get("year") ?? ""),
    name: String(form.get("name") ?? ""),
    netToPar: String(form.get("netToPar") ?? ""),
    note: String(form.get("note") ?? ""),
  });
  if (!parsed.ok) return { ok: false, message: "Check the fields marked ✕.", errors: parsed.errors, at: Date.now() };
  const saved = await supabaseServer().from("fiona_carriers").insert(parsed.value);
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

export async function removeCarrier(year: number): Promise<HallState> {
  await requireAdmin();
  const del = await supabaseServer().from("fiona_carriers").delete().eq("year", year);
  if (del.error) return { ok: false, message: `Couldn't remove it (${del.error.message}).` };
  refresh();
  return { ok: true, message: `${year} removed.` };
}

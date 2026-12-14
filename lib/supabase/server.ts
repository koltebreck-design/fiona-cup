import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseUrl } from "./env";

// The app's SERVER connection. It uses the secret key, which can save data and read
// the round codes, so it must never reach a phone. "server-only" makes the build fail
// if a browser component ever imports this file.

let client: SupabaseClient<Database> | null = null;

export function supabaseServer(): SupabaseClient<Database> {
  if (client) return client;
  const url = supabaseUrl();
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase is not connected yet: the URL or secret key is missing.");
  }
  client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

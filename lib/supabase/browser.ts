"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabasePublicKey, supabaseUrl } from "./env";

// The PHONE connection, used for read-only live updates (Stage 5).
// Its public key can only read, because of the database rules.

let client: SupabaseClient<Database> | null = null;

export function supabaseBrowser(): SupabaseClient<Database> {
  if (client) return client;
  const url = supabaseUrl();
  const key = supabasePublicKey();
  if (!url || !key) throw new Error("Supabase is not connected yet.");
  client = createClient<Database>(url, key, { auth: { persistSession: false } });
  return client;
}

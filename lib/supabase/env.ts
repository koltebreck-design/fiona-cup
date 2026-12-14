// Reads the Supabase settings that Vercel adds when Supabase is connected.
// Both the newer names (publishable / secret key) and the older ones (anon / service role) work.

export function supabaseUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
}

/** Safe to show in the browser: it can only read, because of the database rules. */
export function supabasePublicKey(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

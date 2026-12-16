import { connection } from "next/server";
import { Card, CardTitle } from "../components/ui/card";
import { Tag } from "../components/ui/tag";
import { supabaseServer } from "@/lib/supabase/server";

type Status = { ok: true; rounds: number } | { ok: false; reason: string };

async function checkDatabase(): Promise<Status> {
  await connection(); // check on every visit, not once at build time
  let db;
  try {
    db = supabaseServer();
  } catch {
    return { ok: false, reason: "Supabase isn't connected to this site yet." };
  }
  const events = await db.from("events").select("id", { count: "exact", head: true });
  if (events.error) {
    return {
      ok: false,
      reason: events.error.code === "42P01" || events.error.code === "PGRST205"
        ? "Connected, but the Fiona Golf tables haven't been created yet."
        : `Couldn't reach the database (${events.error.message}).`,
    };
  }
  // Reading a code proves the server key works (phones can't read this table).
  const secrets = await db.from("event_secrets").select("event_id", { head: true });
  if (secrets.error) return { ok: false, reason: "Connected, but the server key can't read the round codes." };
  return { ok: true, rounds: events.count ?? 0 };
}

// All good: one quiet line at the bottom of Settings (it's for whoever builds the app, not the
// group). A problem still gets its own card so nobody misses it.
export async function DbStatus() {
  const status = await checkDatabase();
  if (status.ok) {
    return (
      <p className="caption text-ink-muted">
        ✓ Database connected · {status.rounds} round{status.rounds === 1 ? "" : "s"} saved
      </p>
    );
  }
  return (
    <Card>
      <CardTitle aside={<Tag tone="neutral">✕ Not connected</Tag>}>Database</CardTitle>
      <p className="caption text-ink-muted">{status.reason}</p>
    </Card>
  );
}

export function DbStatusLoading() {
  return <p className="caption text-ink-muted">Checking the database…</p>;
}

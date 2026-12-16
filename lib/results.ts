// Results: who won, who carries Fiona, and the checks for the Hall of Fame and Shame form.
// Pure functions, tested in tests/results.test.ts.

import type { Board, Standing } from "./standings";

/** Players who haven't played all 18 yet (the organizer is warned before finishing). */
export function unfinished(rows: Standing[]): Array<{ id: string; name: string; thru: number }> {
  return rows.filter((r) => !r.finished).map((r) => ({ id: r.player.id, name: r.player.name, thru: r.thru }));
}

/** The winner, or everyone tied for first after countback. */
export function winners(board: Board): Standing[] {
  const started = board.rows.filter((r) => r.thru > 0);
  if (started.length === 0) return [];
  return started.filter((r) => r.position === started[0].position);
}

/**
 * Fiona Cup only: the highest net total carries Fiona. Usually one player; everyone
 * still tied at the bottom after countback carries her together. Needs two players.
 */
export function fionaCarriers(board: Board, isCup: boolean): Standing[] {
  const started = board.rows.filter((r) => r.thru > 0);
  if (!isCup || started.length < 2) return [];
  const last = started[started.length - 1];
  return started.filter((r) => r.position === last.position);
}

export type CarrierRecord = {
  year: number;
  player_id: string | null;
  player_name: string;
  net_to_par: number | null;
  note: string | null;
};

/** The Hall of Shame line for a finished Fiona Cup. */
export function carrierRecord(year: number, carriers: Standing[], courseName: string): CarrierRecord | null {
  return hallRecord(year, carriers, courseName, "Tied after countback");
}

/** The Hall of Fame line for a finished Fiona Cup: the winner, or everyone sharing the Cup. */
export function winnerRecord(year: number, top: Standing[], courseName: string): CarrierRecord | null {
  return hallRecord(year, top, courseName, "Shared the Cup");
}

function hallRecord(year: number, people: Standing[], courseName: string, tiedNote: string): CarrierRecord | null {
  if (people.length === 0) return null;
  const tied = people.length > 1;
  return {
    year,
    player_id: tied ? null : people[0].player.id,
    player_name: people.map((c) => c.player.name).join(" & ").slice(0, 40),
    net_to_par: people[0].netToPar,
    note: `${tied ? `${tiedNote} · ` : ""}${courseName}`.slice(0, 120),
  };
}

export type CarrierFormErrors = Partial<Record<"year" | "name" | "netToPar" | "note", string>>;

/** Checks the "add a past year" form on the Hall of Fame and Shame. */
export function parseCarrierForm(input: { year: string; name: string; netToPar: string; note: string }):
  | { ok: true; value: CarrierRecord }
  | { ok: false; errors: CarrierFormErrors } {
  const errors: CarrierFormErrors = {};
  const year = Number(input.year.trim());
  if (!Number.isInteger(year) || year < 1990 || year > 2100) errors.year = "Enter a year like 2019.";
  const name = input.name.trim();
  if (name.length < 1 || name.length > 40) errors.name = "Enter a name (up to 40 letters).";
  const rawNet = input.netToPar.trim().replace(/^\+/, "").replace("−", "-");
  let netToPar: number | null = null;
  if (rawNet !== "" && rawNet.toUpperCase() !== "E") {
    const n = Number(rawNet);
    if (!Number.isInteger(n) || n < -50 || n > 150) errors.netToPar = "Enter a number like +14, or leave it empty.";
    else netToPar = n;
  } else if (rawNet.toUpperCase() === "E") netToPar = 0;
  const note = input.note.trim();
  if (note.length > 120) errors.note = "Keep the note under 120 letters.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { year, player_id: null, player_name: name, net_to_par: netToPar, note: note || null } };
}

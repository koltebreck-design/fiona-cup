// One player's rounds for their profile: newest first, with their gross score and
// how it stands against par on the holes they played.

export type HistoryEvent = {
  id: string;
  kind: "cup" | "regular";
  year: number;
  play_date: string;
  course_name: string;
  status: "setup" | "live" | "final";
  created_at?: string;
  /** Which holes the round plays; all 18 when not given. */
  holes_played?: "all" | "front" | "back";
};
export type HistoryHole = { event_id: string; number: number; par: number };
export type HistoryScore = { event_id: string; hole_number: number; gross: number };

export type HistoryRound = {
  eventId: string;
  kind: "cup" | "regular";
  year: number;
  date: string;
  course: string;
  status: "setup" | "live" | "final";
  holesPlayed: number;
  /** How many holes the round has: 18, or 9. */
  roundLength: number;
  gross: number;
  /** Gross strokes minus par over the holes played; null before the first hole. */
  toPar: number | null;
  won: boolean;
};

export function roundHistory(
  events: HistoryEvent[],
  holes: HistoryHole[],
  scores: HistoryScore[],
  wonYears: number[] = [],
): HistoryRound[] {
  return events
    .map((e) => {
      const pars = new Map(holes.filter((h) => h.event_id === e.id).map((h) => [h.number, h.par]));
      const mine = scores.filter((s) => s.event_id === e.id);
      const gross = mine.reduce((sum, s) => sum + s.gross, 0);
      const par = mine.reduce((sum, s) => sum + (pars.get(s.hole_number) ?? 0), 0);
      return {
        eventId: e.id,
        kind: e.kind,
        year: e.year,
        date: e.play_date,
        course: e.course_name,
        status: e.status,
        holesPlayed: mine.length,
        roundLength: e.holes_played && e.holes_played !== "all" ? 9 : 18,
        gross,
        toPar: mine.length > 0 ? gross - par : null,
        won: e.kind === "cup" && e.status === "final" && wonYears.includes(e.year),
        created: e.created_at ?? "",
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.created.localeCompare(a.created))
    .map((r) => {
      const { created, ...round } = r;
      void created;
      return round;
    });
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-27" → "Dec 27", without reading the clock. */
export function formatShortDay(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${MONTHS[m - 1] ?? "?"} ${d}`;
}

/** "2026-12-27" → "Dec 27, 2026", without reading the clock. */
export function formatDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${MONTHS[m - 1] ?? "?"} ${d}, ${y}`;
}

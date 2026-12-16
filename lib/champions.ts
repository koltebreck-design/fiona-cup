// The champions ribbon on Home: past Fiona Cup winners, one column per year.

export type RibbonYear = {
  year: number;
  /** Short label, like ’25. */
  short: string;
  /** First names of that year's winner(s), joined with "&"; null for the Cup still to come. */
  names: string | null;
  /** The most recent champion, shown at full brightness. */
  latest: boolean;
};

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;
const shortYear = (y: number) => `’${String(y % 100).padStart(2, "0")}`;

/**
 * Turns `cup_winners` rows into the ribbon: the last `count` Cup years, oldest first
 * (ties share a year), then the next year still waiting for a name.
 * No winners yet gives an empty ribbon, so Home shows nothing at all.
 */
export function championRibbon(rows: { year: number; player_name: string }[], count = 5): RibbonYear[] {
  const byYear = new Map<number, string[]>();
  for (const r of rows) {
    const names = byYear.get(r.year) ?? [];
    const first = firstName(r.player_name);
    if (!names.includes(first)) names.push(first);
    byYear.set(r.year, names);
  }
  const years = [...byYear.keys()].sort((a, b) => a - b).slice(-count);
  if (years.length === 0) return [];
  const last = years[years.length - 1];
  return [
    ...years.map((y) => ({ year: y, short: shortYear(y), names: byYear.get(y)!.join(" & "), latest: y === last })),
    { year: last + 1, short: shortYear(last + 1), names: null, latest: false },
  ];
}

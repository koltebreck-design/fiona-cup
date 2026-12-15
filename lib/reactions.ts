// Reactions on the Feed: five emoji, one tap to add, another to take back.
// Tested in tests/reactions.test.ts.

export const REACTIONS = [
  { id: "fire", emoji: "🔥", label: "Fire" },
  { id: "clap", emoji: "👏", label: "Clap" },
  { id: "laugh", emoji: "😂", label: "Laugh" },
  { id: "skull", emoji: "💀", label: "Dead" },
  { id: "beer", emoji: "🍺", label: "Beer" },
] as const;

export type ReactionId = (typeof REACTIONS)[number]["id"];
export type ReactionRow = { momentKey: string; playerId: string; emoji: ReactionId };

export function isReactionId(x: unknown): x is ReactionId {
  return REACTIONS.some((r) => r.id === x);
}

/** A moment key as the Feed makes them: "birdie:<id>:7:3". Letters, digits, dashes and colons only. */
export function isMomentKey(x: unknown): x is string {
  return typeof x === "string" && /^[a-zA-Z]+:[a-zA-Z0-9:-]{1,110}$/.test(x);
}

export type ReactionCount = { id: ReactionId; emoji: string; label: string; count: number; mine: boolean; who: string[] };

/** For one moment: how many of each emoji, whether this phone's player sent it, and who did. */
export function reactionCounts(rows: ReactionRow[], momentKey: string, me: string | null, names: Map<string, string>): ReactionCount[] {
  const here = rows.filter((r) => r.momentKey === momentKey);
  return REACTIONS.map((r) => {
    const by = here.filter((x) => x.emoji === r.id);
    return {
      ...r,
      count: by.length,
      mine: me !== null && by.some((x) => x.playerId === me),
      who: by.map((x) => names.get(x.playerId) ?? "?"),
    };
  });
}

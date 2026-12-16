// Personas: who you are on the course. Each one adds a mini-challenge to every round you
// join, shown to the whole group on the Games screen. Some are tracked from the scores
// (Grinder, Grip It and Sip It, The Hall Pass, Chaos Agent's bets); the rest run on the
// honor system, which is the point.

import type { Hole } from "./scoring";

export const PERSONA_KEYS = [
  "long-ball",
  "grinder",
  "sandbagger",
  "chaos-agent",
  "grip-it-and-sip-it",
  "mulligan-merchant",
  "hall-pass",
  "big-swing-energy",
  "ball-hunter",
] as const;
export type PersonaKey = (typeof PERSONA_KEYS)[number];

export type Persona = { key: PersonaKey; name: string; icon: string; line: string; rule: string };

export const PERSONAS: Record<PersonaKey, Persona> = {
  "long-ball": {
    key: "long-ball",
    name: "Long Ball",
    icon: "🚀",
    line: "Swings out of their shoes.",
    rule: "Longest drive on their Long Ball hole wins a skin. Outdrive them and it's yours.",
  },
  grinder: {
    key: "grinder",
    name: "Grinder",
    icon: "🪨",
    line: "Ugly pars all day.",
    rule: "No double bogey or worse on the front nine earns a skin.",
  },
  sandbagger: {
    key: "sandbagger",
    name: "Sandbagger",
    icon: "🎒",
    line: "Their handicap is a work of fiction.",
    rule: "Anyone can call “sandbag” once a round. A wrong call buys a beer.",
  },
  "chaos-agent": {
    key: "chaos-agent",
    name: "Chaos Agent",
    icon: "🎲",
    line: "Spins one random side bet for the group each nine.",
    rule: "The app spins the bet. Everyone's in, no backing out.",
  },
  "grip-it-and-sip-it": {
    key: "grip-it-and-sip-it",
    name: "Grip It and Sip It",
    icon: "🍺",
    line: "Here for a good time, not a low score.",
    rule: "Every bogey is a sip. Every birdie, they hand out sips.",
  },
  "mulligan-merchant": {
    key: "mulligan-merchant",
    name: "Mulligan Merchant",
    icon: "🔁",
    line: "The first one never counts.",
    rule: "Two mulligans a round. Each one costs them a round for the group.",
  },
  "hall-pass": {
    key: "hall-pass",
    name: "The Hall Pass",
    icon: "🚪",
    line: "Told the family it was a quick nine.",
    rule: "Last one in on 18 buys the first round.",
  },
  "big-swing-energy": {
    key: "big-swing-energy",
    name: "Big Swing Energy",
    icon: "💥",
    line: "Calls every drive before they hit it.",
    rule: "Miss the fairway after calling it, and the group picks their next club.",
  },
  "ball-hunter": {
    key: "ball-hunter",
    name: "Ball Hunter",
    icon: "🔍",
    line: "Treats the woods like an Easter egg hunt.",
    rule: "Lose a ball, owe a beer. Find one, collect one.",
  },
};

export function isPersonaKey(v: unknown): v is PersonaKey {
  return typeof v === "string" && (PERSONA_KEYS as readonly string[]).includes(v);
}

/** The bets the Chaos Agent can spin, one per nine. */
export const CHAOS_BETS = [
  "Fewest putts on this nine collects a beer from everyone.",
  "Any three-putt on this nine buys the next round.",
  "Best score on the par 3s of this nine wins a beer from each player.",
  "First birdie on this nine gets a free mulligan, to be used on the next nine.",
  "Anyone who lands in a bunker on this nine owes a beer.",
  "Worst score on this nine's hardest hole buys the snacks.",
  "Everyone plays this nine's par 5 or longest hole with one club fewer. Highest score buys.",
  "Longest putt made on this nine collects a beer from everyone.",
] as const;

/** A steady pick from a list: the same round and player always get the same bet. */
function pick(seed: string, n: number): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return (h >>> 0) % n;
}

/** The Chaos Agent's two bets for a round (front and back never match). */
export function chaosBets(eventId: string, playerId: string): { front: string; back: string } {
  const front = pick(`${eventId}:${playerId}:front`, CHAOS_BETS.length);
  let back = pick(`${eventId}:${playerId}:back`, CHAOS_BETS.length - 1);
  if (back >= front) back += 1;
  return { front: CHAOS_BETS[front], back: CHAOS_BETS[back] };
}

/** Long Ball's hole: the first par 5, or the first of the longest holes if there's no par 5. */
export function longBallHole(holes: Hole[]): number | null {
  if (holes.length === 0) return null;
  const sorted = [...holes].sort((a, b) => a.number - b.number);
  const longest = Math.max(...sorted.map((h) => h.par));
  return (sorted.find((h) => h.par >= 5) ?? sorted.find((h) => h.par === longest))?.number ?? null;
}

export type PersonaScore = { playerId: string; holeNumber: number; gross: number; updatedAt?: string };
export type PersonaStatus = { text: string; tone: "go" | "danger" | "neutral" };

/**
 * How the challenge stands in this round, worked out from the scores. Null for the
 * honor-system personas.
 */
export function personaStatus(
  key: PersonaKey,
  ctx: { eventId: string; playerId: string; holes: Hole[]; scores: PersonaScore[]; playerIds: string[]; names: Record<string, string> },
): PersonaStatus | null {
  const par = new Map(ctx.holes.map((h) => [h.number, h.par]));
  const mine = ctx.scores.filter((s) => s.playerId === ctx.playerId && par.has(s.holeNumber));

  switch (key) {
    case "long-ball": {
      const hole = longBallHole(ctx.holes);
      return hole === null ? null : { text: `Hole ${hole} is the Long Ball hole.`, tone: "neutral" };
    }
    case "grinder": {
      const front = mine.filter((s) => s.holeNumber <= 9).sort((a, b) => a.holeNumber - b.holeNumber);
      const blowUp = front.find((s) => s.gross >= (par.get(s.holeNumber) ?? 0) + 2);
      if (blowUp) return { text: `✕ Busted: a double on hole ${blowUp.holeNumber}.`, tone: "danger" };
      const frontHoles = ctx.holes.filter((h) => h.number <= 9).length;
      if (front.length > 0 && front.length >= frontHoles) return { text: "✓ Front nine clean: skin earned.", tone: "go" };
      return { text: front.length === 0 ? "Clean so far. The front nine starts now." : `Still clean through ${front.length}.`, tone: "neutral" };
    }
    case "grip-it-and-sip-it": {
      const sips = mine.filter((s) => s.gross > (par.get(s.holeNumber) ?? 0)).length;
      const given = mine.filter((s) => s.gross < (par.get(s.holeNumber) ?? 0)).length;
      return { text: `${sips} sip${sips === 1 ? "" : "s"} taken · ${given} handed out`, tone: "neutral" };
    }
    case "chaos-agent": {
      const bets = chaosBets(ctx.eventId, ctx.playerId);
      return { text: `Front nine: ${bets.front}\nBack nine: ${bets.back}`, tone: "neutral" };
    }
    case "hall-pass": {
      // The last hole of the round in play order (the holes come from the starting hole).
      const last18 = ctx.holes.at(-1)?.number ?? 18;
      const finals = ctx.playerIds.map((id) => ctx.scores.find((s) => s.playerId === id && s.holeNumber === last18));
      if (finals.some((f) => !f)) return { text: `Waiting for everyone to finish hole ${last18}.`, tone: "neutral" };
      const last = [...finals].sort((a, b) => (b?.updatedAt ?? "").localeCompare(a?.updatedAt ?? ""))[0];
      const who = last ? ctx.names[last.playerId] ?? "Someone" : "Someone";
      return { text: `${who} was last in. The first round is on them.`, tone: "go" };
    }
    default:
      return null;
  }
}

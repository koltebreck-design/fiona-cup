// The "player pass" saved on a phone after typing the round code and picking a name.
// It says which round and which player this phone scores for, with an expiry date
// and a signature only the server can make, so it can't be faked or moved to
// another player. Changing the round code cancels every pass for that round.

import { createHmac, timingSafeEqual } from "node:crypto";

export const PLAYER_PASS_DAYS = 2;

export type PlayerPass = { eventId: string; playerId: string };

function signature(p: PlayerPass, expiresAt: number, key: string): string {
  return createHmac("sha256", key).update(`fiona-player:${p.eventId}:${p.playerId}:${expiresAt}`).digest("base64url");
}

export function makePlayerPass(p: PlayerPass, key: string, now: number, days = PLAYER_PASS_DAYS): string {
  const expiresAt = now + days * 24 * 60 * 60 * 1000;
  return `${p.eventId}.${p.playerId}.${expiresAt}.${signature(p, expiresAt, key)}`;
}

/** Reads the round and player from a pass without checking it (to know which round's key to use). */
export function peekPlayerPass(pass: string | undefined): PlayerPass | null {
  const parts = pass?.split(".") ?? [];
  if (parts.length !== 4 || !parts[0] || !parts[1]) return null;
  return { eventId: parts[0], playerId: parts[1] };
}

/** Returns the round and player when the pass is genuine and not expired, else null. */
export function readPlayerPass(pass: string | undefined, key: string, now: number): PlayerPass | null {
  const p = peekPlayerPass(pass);
  if (!p) return null;
  const [, , expiresRaw, sig] = pass!.split(".");
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= now || !sig) return null;
  const expected = Buffer.from(signature(p, expiresAt, key));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given) ? p : null;
}

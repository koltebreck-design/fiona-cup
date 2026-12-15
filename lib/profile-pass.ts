// The "profile pass" saved on a phone after signing in with an email code or link.
// It holds the account id, an expiry date and a signature only the server can make,
// so it can't be faked, moved to someone else or stretched past its date.

import { createHmac, timingSafeEqual } from "node:crypto";

export const PROFILE_PASS_DAYS = 90;

function signature(userId: string, expiresAt: number, key: string): string {
  return createHmac("sha256", key).update(`fiona-profile:${userId}:${expiresAt}`).digest("base64url");
}

export function makeProfilePass(userId: string, key: string, now: number, days = PROFILE_PASS_DAYS): string {
  const expiresAt = now + days * 24 * 60 * 60 * 1000;
  return `${userId}.${expiresAt}.${signature(userId, expiresAt, key)}`;
}

/** The account id when the pass is genuine and not expired, else null. */
export function readProfilePass(pass: string | undefined, key: string, now: number): string | null {
  const parts = pass?.split(".") ?? [];
  if (parts.length !== 3) return null;
  const [userId, expiresRaw, sig] = parts;
  const expiresAt = Number(expiresRaw);
  if (!userId || !sig || !Number.isFinite(expiresAt) || expiresAt <= now) return null;
  const expected = Buffer.from(signature(userId, expiresAt, key));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given) ? userId : null;
}

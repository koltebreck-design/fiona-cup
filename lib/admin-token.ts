// The "admin pass" saved on your phone after you type the admin code.
// It holds an expiry date plus a signature that only the server can make, so it
// can't be faked or extended. Changing the admin code cancels every old pass.

import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_PASS_DAYS = 30;

function signature(expiresAt: number, key: string): string {
  return createHmac("sha256", key).update(`fiona-admin:${expiresAt}`).digest("base64url");
}

export function makeAdminPass(key: string, now: number, days = ADMIN_PASS_DAYS): string {
  const expiresAt = now + days * 24 * 60 * 60 * 1000;
  return `${expiresAt}.${signature(expiresAt, key)}`;
}

export function isValidAdminPass(pass: string | undefined, key: string, now: number): boolean {
  if (!pass) return false;
  const [expiresRaw, sig] = pass.split(".");
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= now || !sig) return false;
  const expected = Buffer.from(signature(expiresAt, key));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Compares two codes without leaking how many characters matched. */
export function sameCode(a: string, b: string): boolean {
  const ha = createHmac("sha256", "compare").update(a).digest();
  const hb = createHmac("sha256", "compare").update(b).digest();
  return timingSafeEqual(ha, hb) && a.length === b.length;
}

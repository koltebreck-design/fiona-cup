import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { isValidAdminPass, makeAdminPass, sameCode, ADMIN_PASS_DAYS } from "./admin-token";

// Admin access for Setup and Players. The admin code is the ADMIN_CODE setting
// in Vercel (Project → Settings → Environment Variables), never in the code.

const COOKIE = "fiona_admin";

function signingKey(): string | null {
  const code = process.env.ADMIN_CODE;
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!code || !secret) return null;
  return `${code}:${secret}`;
}

export function adminCodeIsSet(): boolean {
  return Boolean(process.env.ADMIN_CODE);
}

export async function isAdmin(): Promise<boolean> {
  const key = signingKey();
  if (!key) return false;
  const jar = await cookies();
  await io(); // the time is read fresh on every visit
  return isValidAdminPass(jar.get(COOKIE)?.value, key, Date.now());
}

/** Use at the top of every admin Server Action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new Error("Admin access needed. Unlock the admin tools in Settings first.");
}

/** Checks the code and, if right, saves the admin pass on this phone. */
export async function signInAdmin(code: string): Promise<boolean> {
  const expected = process.env.ADMIN_CODE;
  const key = signingKey();
  if (!expected || !key || !sameCode(code, expected)) {
    // Slow down guessing.
    await new Promise((r) => setTimeout(r, 800));
    return false;
  }
  const jar = await cookies();
  jar.set(COOKIE, makeAdminPass(key, Date.now()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_PASS_DAYS * 24 * 60 * 60,
  });
  return true;
}

export async function signOutAdmin(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

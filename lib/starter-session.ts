import "server-only";
import { cookies } from "next/headers";
import { addToStarterPass, readStarterPass, STARTER_PASS_DAYS } from "./starter-pass";

// The rounds this phone set up (see lib/starter-pass.ts), saved in a signed cookie.

const COOKIE = "fiona_starter";

function signingKey(): string | null {
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  return secret ? `starter:${secret}` : null;
}

export async function roundsStartedHere(): Promise<string[]> {
  const key = signingKey();
  if (!key) return [];
  return readStarterPass((await cookies()).get(COOKIE)?.value, key);
}

export async function rememberStartedHere(eventId: string): Promise<void> {
  const key = signingKey();
  if (!key) return;
  const jar = await cookies();
  jar.set(COOKIE, addToStarterPass(jar.get(COOKIE)?.value, eventId, key), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: STARTER_PASS_DAYS * 24 * 60 * 60,
  });
}

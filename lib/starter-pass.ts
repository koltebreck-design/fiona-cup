// The "starter pass": a phone that sets up a round keeps a signed note saying so, so it can
// delete that round later. Holds the last few rounds this phone started, each with a
// signature only the server can make. Also: who may delete a round.

import { createHmac, timingSafeEqual } from "node:crypto";

export const STARTER_PASS_DAYS = 60;
const KEEP = 5;

function signature(eventId: string, key: string): string {
  return createHmac("sha256", key).update(`fiona-starter:${eventId}`).digest("base64url");
}

/** The rounds in a pass whose signatures are genuine. */
export function readStarterPass(pass: string | undefined, key: string): string[] {
  if (!pass) return [];
  return pass.split("~").flatMap((part) => {
    const [eventId, sig] = part.split(".");
    if (!eventId || !sig) return [];
    const expected = Buffer.from(signature(eventId, key));
    const given = Buffer.from(sig);
    return expected.length === given.length && timingSafeEqual(expected, given) ? [eventId] : [];
  });
}

/** Adds a round to the pass (newest first), keeping the last five. */
export function addToStarterPass(pass: string | undefined, eventId: string, key: string): string {
  const ids = [eventId, ...readStarterPass(pass, key).filter((id) => id !== eventId)].slice(0, KEEP);
  return ids.map((id) => `${id}.${signature(id, key)}`).join("~");
}

export type DeleteCheck = { ok: true } | { ok: false; reason: string };

/**
 * A round can be deleted while it's getting ready or in progress (a finished round has
 * results and may be in the Hall), only by whoever started it: the phone that set it up,
 * the signed-in person who set it up, or an admin.
 */
export function canDeleteRound(
  round: { id: string; status: "setup" | "live" | "final"; createdBy: string | null },
  who: { admin: boolean; startedHere: string[]; userId: string | null },
): DeleteCheck {
  if (round.status === "final") return { ok: false, reason: "A finished round can't be deleted. Reopen it first." };
  const starter = who.startedHere.includes(round.id) || (who.userId !== null && who.userId === round.createdBy);
  if (!starter && !who.admin) return { ok: false, reason: "Only whoever started this round (or an admin) can delete it." };
  return { ok: true };
}

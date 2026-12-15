"use server";

import { refresh } from "next/cache";
import { sameCode } from "@/lib/admin-token";
import { loadCurrentEvent, loadJoinCode } from "@/lib/data/event";
import { forgetJoinedPlayer, saveJoinedPlayer } from "@/lib/player-session";
import { linkSignedInPlayer } from "@/lib/profile-session";

// The Join screen: check the round code, then save who this phone is.

export type JoinPlayer = { id: string; name: string; foursome: number };
export type CodeResult = { ok: true; players: JoinPlayer[] } | { ok: false; message: string };

async function checkCode(code: string): Promise<{ eventId: string; players: JoinPlayer[] } | string> {
  const loaded = await loadCurrentEvent();
  if (loaded.state === "offline") return loaded.reason;
  if (loaded.state === "empty") return "There's no round set up yet.";
  const expected = await loadJoinCode(loaded.data.event.id);
  if (!expected || !sameCode(code, expected)) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return "That code doesn't match. Check with the organizer.";
  }
  const players = loaded.data.roster.map((p) => ({ id: p.playerId, name: p.name, foursome: p.foursome }));
  return { eventId: loaded.data.event.id, players };
}

export async function enterCode(code: string): Promise<CodeResult> {
  const checked = await checkCode(String(code).trim());
  if (typeof checked === "string") return { ok: false, message: checked };
  if (checked.players.length === 0) return { ok: false, message: "No players have been added to this round yet." };
  return { ok: true, players: checked.players };
}

export async function joinRound(code: string, playerId: string): Promise<{ ok: boolean; message?: string }> {
  const checked = await checkCode(String(code).trim());
  if (typeof checked === "string") return { ok: false, message: checked };
  if (!checked.players.some((p) => p.id === playerId)) return { ok: false, message: "Pick your name from the list." };
  if (!(await saveJoinedPlayer({ eventId: checked.eventId, playerId }))) {
    return { ok: false, message: "Couldn't save on this phone. Try again." };
  }
  await linkSignedInPlayer(playerId);
  return { ok: true };
}

export async function leaveRound(): Promise<void> {
  await forgetJoinedPlayer();
  refresh();
}

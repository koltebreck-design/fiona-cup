"use server";

import { roundLine } from "@/lib/round-name";
import { refresh } from "next/cache";
import { sameCode } from "@/lib/admin-token";
import { findRoundByCode, loadEventById, loadJoinCode } from "@/lib/data/event";
import { forgetJoinedPlayer, saveJoinedPlayer } from "@/lib/player-session";
import { linkSignedInPlayer } from "@/lib/profile-session";

// The Join screen: check the round code, then save who this phone is.

export type JoinPlayer = { id: string; name: string; foursome: number };
export type CodeResult = { ok: true; title: string; players: JoinPlayer[] } | { ok: false; message: string };

async function checkCode(code: string): Promise<{ eventId: string; title: string; players: JoinPlayer[] } | string> {
  // Any round that's getting ready or in progress can be joined with its own code.
  const eventId = /^\d{4}$/.test(code) ? await findRoundByCode(code) : null;
  const loaded = eventId ? await loadEventById(eventId) : null;
  if (loaded?.state === "offline") return loaded.reason;
  if (!loaded || loaded.state !== "ready") {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return "That code doesn't match a round that's on. Check with whoever started it.";
  }
  const { event, roster } = loaded.data;
  const expected = await loadJoinCode(event.id);
  if (!expected || !sameCode(code, expected)) return "That code doesn't match. Check with whoever started the round.";
  const players = roster.map((p) => ({ id: p.playerId, name: p.name, foursome: p.foursome }));
  return { eventId: event.id, title: roundLine(event), players };
}

export async function enterCode(code: string): Promise<CodeResult> {
  const checked = await checkCode(String(code).trim());
  if (typeof checked === "string") return { ok: false, message: checked };
  if (checked.players.length === 0) return { ok: false, message: "No players have been added to this round yet." };
  return { ok: true, title: checked.title, players: checked.players };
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

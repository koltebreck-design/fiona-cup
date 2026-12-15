"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Avatar } from "../components/avatar";
import { FormMessage } from "../components/ui/field";
import { formatIndex } from "@/lib/profile-rules";
import type { Person } from "@/lib/people";
import { addFriendsToRound, type ActionState } from "../setup/actions";

// Players screen, "Add friends": tick your friends and add them in one go. Their name and
// handicap index come from their profile, and each lands in the first foursome with room
// (move them after if you like).
export function FriendPicker({ eventId, friends, hasFriends }: { eventId: string; friends: Person[]; hasFriends: boolean }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const add = () =>
    start(async () => {
      const res = await addFriendsToRound(eventId, picked);
      setState(res);
      if (res.ok) setPicked([]);
    });

  if (friends.length === 0) {
    return (
      <p className="caption text-ink-muted">
        {hasFriends ? "Everyone on your friends list is in. Find more on" : "No friends yet. Add them on"}{" "}
        <Link href="/people" className="font-bold text-accent-ink underline">People</Link>.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {friends.map((f) => {
          const on = picked.includes(f.id);
          return (
            <li key={f.id}>
              <label
                className={`flex min-h-tap cursor-pointer items-center gap-3 rounded-control border px-3 py-2 ${
                  on ? "border-accent-line border-accent" : "border-line"
                }`}
              >
                <input type="checkbox" checked={on} onChange={() => toggle(f.id)} className="sr-only" />
                <span
                  aria-hidden
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-tag border caption font-bold ${
                    on ? "border-accent bg-accent text-on-accent" : "border-line-strong"
                  }`}
                >
                  {on ? "✓" : ""}
                </span>
                <Avatar name={f.displayName} photoUrl={f.photoUrl} color={f.color} size={40} decorative />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="body truncate font-display font-bold">{f.displayName}</span>
                  <span className="caption text-ink-muted">Index {formatIndex(f.handicapIndex)}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <FormMessage state={state} />
      <button
        type="button"
        onClick={add}
        disabled={pending || picked.length === 0}
        className="inline-flex min-h-tap items-center justify-center gap-2 rounded-control border border-line-strong bg-surface-raised px-6 label text-ink disabled:opacity-50"
      >
        {pending ? "Adding…" : picked.length === 0 ? "Tick friends to add" : `Add ${picked.length} friend${picked.length === 1 ? "" : "s"}`}
      </button>
    </div>
  );
}

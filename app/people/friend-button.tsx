"use client";

import { useState, useTransition } from "react";
import { addFriend, removeFriend } from "./actions";

// "Add" / "✓ Friend": one tap adds someone to your friends list, no approval needed.
// `compact` is the small one on a directory row; the full one (public profile) also offers
// "Remove friend". It flips right away and flips back if the save fails.
export function FriendButton({ personId, isFriend, compact = false }: { personId: string; isFriend: boolean; compact?: boolean }) {
  const [friend, setFriend] = useState(isFriend);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const toggle = (next: boolean) =>
    start(async () => {
      setFriend(next);
      setProblem(null);
      const res = next ? await addFriend(personId) : await removeFriend(personId);
      if (!res.ok) {
        setFriend(!next);
        setProblem(res.message ?? "Couldn't save that. Try again.");
      }
    });

  if (compact) {
    return friend ? (
      <span className="inline-flex min-h-tap shrink-0 items-center gap-1 px-2 caption font-bold text-accent-ink">
        <span aria-hidden>✓</span> Friend
      </span>
    ) : (
      <button
        type="button"
        onClick={() => toggle(true)}
        disabled={pending}
        className="inline-flex min-h-tap shrink-0 items-center gap-1 rounded-control border border-line-strong px-3 caption font-bold text-ink disabled:opacity-50"
      >
        <span aria-hidden>+</span> Add
        {problem && <span className="sr-only">{problem}</span>}
      </button>
    );
  }

  return (
    <div className="flex flex-col items-stretch gap-2">
      {friend ? (
        <div className="flex items-center justify-between gap-3 rounded-control border border-accent px-4 py-2">
          <span className="body font-semibold text-accent-ink">
            <span aria-hidden>✓</span> Friends
          </span>
          <button type="button" onClick={() => toggle(false)} disabled={pending} className="min-h-tap caption text-ink-muted underline disabled:opacity-50">
            Remove friend
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => toggle(true)}
          disabled={pending}
          className="inline-flex min-h-tap items-center justify-center gap-2 rounded-control border border-line-strong glass px-6 body font-semibold text-ink disabled:opacity-50"
        >
          <span aria-hidden>+</span> Add friend
        </button>
      )}
      {problem && <p role="alert" className="caption text-danger">✕ {problem}</p>}
    </div>
  );
}

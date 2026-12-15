import Link from "next/link";
import { Avatar } from "../components/avatar";
import { formatIndex } from "@/lib/profile-rules";
import { PERSONAS } from "@/lib/personas";
import type { Person } from "@/lib/people";
import { FriendButton } from "./friend-button";

// One person in the directory or a friends list: their picture, name, nickname and index.
// Tapping opens their profile. `friend` is null when you're signed out (no Add button) and
// "me" on your own row.
export function PersonRow({ person: p, friend }: { person: Person; friend: boolean | null | "me" }) {
  return (
    <li className="flex items-center gap-2 rounded-control border border-line bg-surface-raised pr-2">
      <Link href={`/people/${p.id}`} className="flex min-h-tap min-w-0 flex-1 items-center gap-3 px-3 py-2">
        <Avatar name={p.displayName} photoUrl={p.photoUrl} color={p.color} size={48} decorative />
        <span className="flex min-w-0 flex-col">
          <span className="body truncate font-display font-bold">{p.displayName}</span>
          <span className="caption truncate text-ink-muted">
            {[p.nickname && `“${p.nickname}”`, `Index ${formatIndex(p.handicapIndex)}`, p.persona && PERSONAS[p.persona].name]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </Link>
      {friend === "me" ? (
        <span className="px-2 caption text-ink-muted">You</span>
      ) : friend !== null ? (
        <FriendButton personId={p.id} isFriend={friend} compact />
      ) : null}
    </li>
  );
}

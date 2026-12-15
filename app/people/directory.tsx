"use client";

import { useState } from "react";
import { searchPeople, type Person } from "@/lib/people";
import { PersonRow } from "./person-row";

// The People directory: everyone with a profile, or just your friends, with a search box.
// The search runs on the phone as you type (the list is small).
export function Directory({
  people,
  friendIds,
  meId,
}: {
  people: Person[];
  friendIds: string[];
  /** null when signed out: no Friends tab and no Add buttons. */
  meId: string | null;
}) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<"everyone" | "friends">(meId && friendIds.length > 0 ? "friends" : "everyone");
  const friends = new Set(friendIds);
  const pool = show === "friends" ? people.filter((p) => friends.has(p.id)) : people;
  const hits = searchPeople(pool, query);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="sr-only">Search people</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or nickname"
          autoComplete="off"
          className="min-h-tap w-full rounded-control border border-line-strong bg-surface-sunken px-3 body"
        />
      </label>

      {meId && (
        <div role="tablist" aria-label="Who to show" className="flex gap-1 rounded-control border border-line bg-surface-sunken p-1">
          {(
            [
              ["friends", `Friends · ${friendIds.length}`],
              ["everyone", `Everyone · ${people.length}`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={show === id}
              onClick={() => setShow(id)}
              className={`min-h-tap grow rounded-tag border-b-accent-line px-2 caption font-bold ${
                show === id ? "border-primary bg-surface-raised text-primary-ink" : "border-transparent text-ink-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {hits.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {hits.map((p) => (
            <PersonRow key={p.id} person={p} friend={meId === null ? null : p.id === meId ? "me" : friends.has(p.id)} />
          ))}
        </ul>
      ) : (
        <p className="caption rounded-control border border-dashed border-line-strong px-4 py-3 text-ink-muted">
          {query.trim()
            ? `Nobody matches “${query.trim()}”.`
            : show === "friends"
              ? "No friends yet. Switch to Everyone and tap Add."
              : "Nobody has a profile yet."}
        </p>
      )}
    </div>
  );
}

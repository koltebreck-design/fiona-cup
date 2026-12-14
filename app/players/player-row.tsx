"use client";

import { useState } from "react";
import { Tag } from "../components/ui/tag";
import type { Course } from "@/lib/setup-rules";
import { PlayerEditor, type EditablePlayer } from "./player-editor";

export type RowPlayer = {
  playerId: string;
  name: string;
  foursome: number;
  handicapIndex: number | null;
  usualScore: number | null;
  courseHandicap: number;
  nassauTeam: "A" | "B" | null;
};

function indexText(index: number): string {
  return index < 0 ? `+${Math.abs(index).toFixed(1)}` : index.toFixed(1);
}

export function PlayerRow({
  player,
  admin,
  eventId,
  course,
  nassauOn,
  roster,
}: {
  roster: Array<{ playerId: string; foursome: number }>;
  player: RowPlayer;
  admin: boolean;
  eventId: string;
  course: Course;
  nassauOn: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const manual = player.handicapIndex === null;

  if (editing) {
    const initial: EditablePlayer = {
      playerId: player.playerId,
      name: player.name,
      foursome: String(player.foursome),
      handicapType: manual ? "manual" : "index",
      handicapIndex: manual ? "" : indexText(player.handicapIndex!),
      averageScore: player.usualScore === null ? "" : String(player.usualScore),
      nassauTeam: player.nassauTeam ?? "",
    };
    return (
      <li className="rounded-card border-accent-line border-accent bg-surface-raised p-4">
        <PlayerEditor eventId={eventId} course={course} nassauOn={nassauOn} initial={initial} roster={roster} onDone={() => setEditing(false)} />
      </li>
    );
  }

  const content = (
    <>
      <span className="flex min-w-0 flex-col">
        <span className="flex flex-wrap items-center gap-2">
          <span className="heading">{player.name}</span>
          {manual && <Tag tone="amber">Manual</Tag>}
          {nassauOn && player.nassauTeam && <Tag tone="accent">Team {player.nassauTeam}</Tag>}
        </span>
        <span className="caption text-ink-muted">
          {manual
            ? player.usualScore
              ? `No index · usually shoots ${player.usualScore}`
              : "No handicap index"
            : `Index ${indexText(player.handicapIndex!)}`}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <span className="flex flex-col items-end">
          <span className="score">{player.courseHandicap}</span>
          <span className="caption text-ink-muted">course hcp</span>
        </span>
        {admin && <span className="label text-accent-ink">Edit</span>}
      </span>
    </>
  );

  const rowClass =
    "flex min-h-tap w-full items-center justify-between gap-3 rounded-control border border-line bg-surface-raised px-4 py-2 text-left";

  return (
    <li>
      {admin ? (
        <button type="button" className={rowClass} onClick={() => setEditing(true)} aria-label={`Edit ${player.name}`}>
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  );
}

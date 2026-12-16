import type { ReactNode } from "react";

/**
 * Rules and explanations, folded away: a quiet "ⓘ How it works" line that opens the text
 * under it. People read the rules once; after that they stay out of the way. Uses the
 * browser's own fold-out (<details>), so it works without any script.
 */
export function InfoNote({ title = "How it works", children }: { title?: string; children: ReactNode }) {
  return (
    <details className="info-note group">
      <summary className="flex min-h-tap cursor-pointer items-center gap-2 caption text-ink-muted">
        <span aria-hidden className="body">ⓘ</span>
        <span>{title}</span>
        <span aria-hidden className="info-note-chevron">⌄</span>
      </summary>
      <div className="caption flex flex-col gap-2 pb-2 text-ink-muted">{children}</div>
    </details>
  );
}

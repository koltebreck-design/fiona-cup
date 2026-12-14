import type { ReactNode } from "react";

export function PageTitle({ title, caption, aside }: { title: string; caption?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="title">{title}</h1>
        {caption && <p className="caption text-ink-muted">{caption}</p>}
      </div>
      {aside}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="label text-ink-muted">{children}</h2>;
}

export function SampleNotice() {
  return (
    <p className="caption rounded-control border border-dashed border-line-strong px-3 py-2 text-ink-muted">
      Sample data. Real scores arrive in a later stage.
    </p>
  );
}

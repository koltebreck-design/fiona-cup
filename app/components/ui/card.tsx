import type { ReactNode } from "react";

// Cards and panels: 12px corners, a hairline border, never a shadow.
export function Card({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "li" | "article";
}) {
  return (
    <Tag className={`rounded-card border border-line bg-surface-raised p-4 ${className}`}>
      {children}
    </Tag>
  );
}

export function CardTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="heading">{children}</h2>
      {aside}
    </div>
  );
}

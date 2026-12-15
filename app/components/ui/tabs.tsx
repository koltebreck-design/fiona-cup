"use client";

import { useState, type ReactNode } from "react";

// Segmented tabs. The selected tab uses the main color (an active state) and also gets a thick underline and bold text.
export function Tabs({ tabs }: { tabs: Array<{ id: string; label: string; content: ReactNode }> }) {
  const [active, setActive] = useState(tabs[0].id);
  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" className="flex gap-1 rounded-control border border-line bg-surface-sunken p-1">
        {tabs.map((t) => {
          const selected = t.id === active;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              onClick={() => setActive(t.id)}
              className={`min-h-tap grow rounded-tag border-b-accent-line px-2 caption font-bold ${
                selected ? "border-primary bg-surface-raised text-primary-ink" : "border-transparent text-ink-muted"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={t.id !== active}>
          {t.content}
        </div>
      ))}
    </div>
  );
}

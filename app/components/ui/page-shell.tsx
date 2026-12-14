import type { ReactNode } from "react";

// Every screen sits in the same column, with room at the bottom for the tab bar.
export function Page({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-6 pb-12">{children}</main>;
}

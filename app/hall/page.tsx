import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { LogoMark } from "../components/logo-badge";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { CupTag, FionaTag, Tag } from "../components/ui/tag";
import { isAdmin } from "@/lib/admin-session";
import { formatToPar } from "@/lib/scoring";
import { supabaseServer } from "@/lib/supabase/server";
import type { Hall } from "./actions";
import { AddCarrier, RemoveCarrier } from "./admin-tools";

const COPY = {
  fame: { title: "Hall of Fame", caption: "Every Fiona Cup winner, by year.", empty: "The first name goes up when a Fiona Cup is finished. The Cup is waiting." },
  shame: { title: "Hall of Shame", caption: "Everyone who has carried Fiona home from the Fiona Cup, by year.", empty: "The first name goes up when a Fiona Cup is finished. Fiona is waiting." },
} as const;

export default function HallPage({ searchParams }: PageProps<"/hall">) {
  return (
    <Page>
      <Suspense fallback={<Card><p className="caption text-ink-muted">Loading the Hall…</p></Card>}>
        <HallBody searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function HallBody({ searchParams }: { searchParams: PageProps<"/hall">["searchParams"] }) {
  await cookies(); // read on every visit
  const hall: Hall = (await searchParams).show === "shame" ? "shame" : "fame";
  const copy = COPY[hall];
  let rows;
  try {
    const res = await supabaseServer()
      .from(hall === "fame" ? "cup_winners" : "fiona_carriers")
      .select("*")
      .order("year", { ascending: false });
    if (res.error) throw new Error(res.error.message);
    rows = res.data ?? [];
  } catch (e) {
    return (
      <>
        <PageTitle title={copy.title} caption={copy.caption} />
        <Card>
          <CardTitle>Can&apos;t load the {copy.title}</CardTitle>
          <p className="caption text-ink-muted">{e instanceof Error ? e.message : "The database didn't answer."}</p>
        </Card>
      </>
    );
  }
  const admin = await isAdmin();
  const counts = new Map<string, number>();
  rows.forEach((h) => counts.set(h.player_name, (counts.get(h.player_name) ?? 0) + 1));

  return (
    <>
      <PageTitle title={copy.title} caption={copy.caption} />
      <nav aria-label="Fame or Shame" className="flex gap-1 rounded-control border border-line bg-surface-sunken p-1">
        {(["fame", "shame"] as const).map((h) => (
          <Link
            key={h}
            href={`/hall?show=${h}`}
            aria-current={h === hall ? "page" : undefined}
            className={`flex min-h-tap grow items-center justify-center gap-2 rounded-tag border-b-accent-line px-2 caption font-bold ${
              h === hall ? "border-primary bg-surface-raised text-primary-ink" : "border-transparent text-ink-muted"
            }`}
          >
            {h === "fame" ? "★ Fame" : "✕ Shame"}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 text-center">
          <LogoMark size={72} />
          <CardTitle>Nobody yet</CardTitle>
          <p className="caption text-ink-muted">{copy.empty}</p>
        </Card>
      ) : (
        <ol className="flex flex-col gap-2">
          {rows.map((h, i) => {
            const keeper = hall === "shame" && i === 0; // whoever has Fiona now: the Fiona spot
            return (
              <li
                key={h.year}
                className={`flex min-h-tap items-center gap-4 rounded-control border px-4 py-3 ${
                  keeper ? "border-transparent bg-surface-raised shadow-glow" : "border-line bg-surface-raised"
                }`}
              >
                <span className="score text-ink-muted">{h.year}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="heading">{h.player_name}</span>
                    {keeper && <FionaTag />}
                    {hall === "fame" && i === 0 && <CupTag />}
                    {(counts.get(h.player_name) ?? 0) > 1 && <Tag tone="neutral">×{counts.get(h.player_name)}</Tag>}
                  </span>
                  {h.note && <span className="caption text-ink-muted">{h.note}</span>}
                </span>
                {h.net_to_par !== null && (
                  <span className="flex flex-col items-end">
                    <span className="score">{formatToPar(h.net_to_par)}</span>
                    <span className="caption text-ink-muted">net</span>
                  </span>
                )}
                {admin && <RemoveCarrier hall={hall} year={h.year} name={h.player_name} />}
              </li>
            );
          })}
        </ol>
      )}
      {admin && <AddCarrier key={hall} hall={hall} />}
    </>
  );
}

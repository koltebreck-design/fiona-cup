import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { LogoMark } from "../components/logo-badge";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { CupTag, FionaTag, Tag } from "../components/ui/tag";
import type { Database } from "@/lib/supabase/database.types";
import { isAdmin } from "@/lib/admin-session";
import { formatToPar } from "@/lib/scoring";
import { supabaseServer } from "@/lib/supabase/server";
import type { Hall } from "./actions";
import { AddCarrier, RemoveCarrier } from "./admin-tools";
import { Shelf, Trophy } from "./trophies";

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
        <>
          <Keeper hall={hall} row={rows[0]} count={counts.get(rows[0].player_name) ?? 1} admin={admin} />
          {rows.length > 1 && (
            <section aria-label={hall === "fame" ? "Past winners" : "Past carriers"} className="flex flex-col gap-4">
              {shelves(rows.slice(1)).map((shelf) => (
                <div key={shelf[0].year} className="flex flex-col gap-2">
                  <ol className="grid grid-cols-4 items-start gap-2 px-1">
                    {shelf.map((h) => (
                      <li key={h.year} className="flex min-w-0 flex-col items-center gap-1 text-center">
                        <Trophy hall={hall} width={hall === "fame" ? 40 : 34} />
                        <span className="caption font-bold text-ink-muted">{h.year}</span>
                        <span className="w-full break-words font-display font-bold">{h.player_name}</span>
                        {(counts.get(h.player_name) ?? 0) > 1 && <Tag tone="neutral">×{counts.get(h.player_name)}</Tag>}
                        {h.net_to_par !== null && <span className="caption text-ink-muted">{formatToPar(h.net_to_par)} net</span>}
                        {h.note && <span className="w-full break-words caption text-ink-muted line-clamp-3">{h.note}</span>}
                        {admin && <RemoveCarrier hall={hall} year={h.year} name={h.player_name} />}
                      </li>
                    ))}
                  </ol>
                  <Shelf />
                </div>
              ))}
            </section>
          )}
        </>
      )}
      {admin && <AddCarrier key={hall} hall={hall} />}
    </>
  );
}

type Row = Database["public"]["Tables"]["cup_winners"]["Row"];

/** Past years, four trophies to a shelf, newest first. */
function shelves(rows: Row[]): Row[][] {
  const out: Row[][] = [];
  for (let i = 0; i < rows.length; i += 4) out.push(rows.slice(i, i + 4));
  return out;
}

/** The newest year on a shelf of its own: the Cup champ, or whoever has Fiona now (the Fiona spot). */
function Keeper({ hall, row, count, admin }: { hall: Hall; row: Row; count: number; admin: boolean }) {
  const shame = hall === "shame";
  return (
    <section aria-label={shame ? "Has Fiona now" : "The champ"} className="flex flex-col items-center gap-3 text-center">
      <h2 className="label text-ink-muted">{shame ? "Has Fiona now" : "The champ"}</h2>
      <Trophy hall={hall} width={shame ? 84 : 96} />
      <div
        className={`flex max-w-full flex-col items-center gap-1 rounded-control border bg-surface-raised px-6 py-2 ${
          shame ? "border-transparent shadow-glow" : "border-amber"
        }`}
      >
        <span className="flex flex-wrap items-center justify-center gap-2">
          <span className="heading break-words">{row.player_name}</span>
          {shame ? <FionaTag /> : <CupTag />}
          {count > 1 && <Tag tone="neutral">×{count}</Tag>}
        </span>
        <span className="caption text-ink-muted">
          {row.year}
          {row.net_to_par !== null && ` · ${formatToPar(row.net_to_par)} net`}
        </span>
        {row.note && <span className="caption text-ink-muted">{row.note}</span>}
        {admin && <RemoveCarrier hall={hall} year={row.year} name={row.player_name} />}
      </div>
      <div className="w-full">
        <Shelf />
      </div>
    </section>
  );
}

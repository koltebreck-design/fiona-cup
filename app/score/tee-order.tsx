"use client";

import { useEffect, useState, useTransition } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { supabasePublicKey, supabaseUrl } from "@/lib/supabase/env";
import { Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { spinTeeOrder } from "./actions";
import { TeeArt } from "./tee-art";

type Player = { id: string; name: string };

const SPIN_MS = 2200;
const PAUSE_MS = 700;

/**
 * This foursome's teeing order, kept live: when someone else in the group spins, the
 * new order shows up here too. Used by the Score screen to order the player cards.
 */
export function useTeeOrder(eventId: string, foursome: number, initial: string[] | null) {
  const [order, setOrder] = useState<string[] | null>(initial);
  useEffect(() => {
    if (!supabaseUrl() || !supabasePublicKey()) return;
    const db = supabaseBrowser();
    const channel = db
      .channel(`tee-${eventId}-${foursome}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tee_orders", filter: `event_id=eq.${eventId}` }, async () => {
        const { data } = await db.from("tee_orders").select("player_ids").eq("event_id", eventId).eq("foursome", foursome).maybeSingle();
        if (data) setOrder(data.player_ids);
      })
      .subscribe();
    return () => {
      db.removeChannel(channel);
    };
  }, [eventId, foursome]);
  return [order, setOrder] as const;
}

/**
 * Teeing order for the foursome, on hole 1 only. "Spin the tee" asks the server for a fair
 * random order, then a white tee spins among the names and picks them one by one. Once
 * there's an order the card folds to one line (tap it to see the order or spin again),
 * and the player cards below follow that order.
 */
export function TeeOrder({
  eventId,
  players,
  order,
  onOrder,
  locked,
}: {
  eventId: string;
  players: Player[];
  order: string[] | null;
  onOrder: (order: string[]) => void;
  locked: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [spinning, setSpinning] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? "?";

  function spin() {
    setError(null);
    start(async () => {
      const result = await spinTeeOrder({ eventId });
      if (!result.ok) return setError(result.message);
      setSpinning(result.order);
    });
  }

  const spinner = spinning && (
    <Spinner
      players={players}
      order={spinning}
      onDone={() => {
        onOrder(spinning);
        setSpinning(null);
        setOpen(false);
      }}
    />
  );

  // Folded: one line with the order. Tap to open it.
  if (order && !open) {
    return (
      <>
        <button
          type="button"
          aria-expanded={false}
          onClick={() => setOpen(true)}
          className="flex min-h-tap w-full items-center justify-between gap-3 rounded-control border border-line bg-surface-raised px-4 py-2 text-left"
        >
          <span className="flex min-w-0 items-center gap-3">
            <TeeIcon id="tee-small" className="h-8 w-auto shrink-0" />
            <span className="flex min-w-0 flex-col">
              <span className="label text-ink-muted">Teeing order</span>
              <span className="body truncate font-bold">{order.map(name).join(", ")}</span>
            </span>
          </span>
          <span className="caption font-bold text-accent-ink">Show</span>
        </button>
        {spinner}
      </>
    );
  }

  return (
    <Card className="flex flex-col gap-3">
      <CardTitle aside={order ? <button type="button" onClick={() => setOpen(false)} className="flex min-h-tap items-center caption font-bold text-accent-ink">Hide</button> : undefined}>
        Teeing order
      </CardTitle>
      {order ? (
        <ol className="flex flex-col gap-1">
          {order.map((id, i) => (
            <li key={id} className="flex items-center gap-3 body">
              <span className="w-6 font-bold text-ink-muted">{i + 1}</span>
              <span className="font-display font-bold">{name(id)}</span>
              {i === 0 && <span className="caption text-ink-muted">tees off first</span>}
            </li>
          ))}
        </ol>
      ) : (
        <p className="caption text-ink-muted">
          {locked ? "No order was spun for this round." : "Not picked yet. Spin the tee to pick who hits first."}
        </p>
      )}
      {!locked && (
        <Button className="w-full" onClick={spin} disabled={pending || spinning !== null}>
          <TeeIcon id="tee-button" className="h-6 w-auto" />
          {pending ? "Spinning…" : order ? "Spin again" : "Spin the tee"}
        </Button>
      )}
      {error && <p className="caption text-danger" role="alert">✕ {error}</p>}
      {spinner}
    </Card>
  );
}

/** The full-screen spin: the tee points at each name in turn; picked names leave the circle. */
function Spinner({ players, order, onDone }: { players: Player[]; order: string[]; onDone: () => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [angle, setAngle] = useState(0);
  const [landed, setLanded] = useState<string | null>(null);
  // Honor the phone's "reduce motion" setting.
  const [reduce] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const remaining = players.filter((p) => !picked.includes(p.id));
  const done = picked.length === order.length;

  // Each name sits at an even spot around the circle (0° is straight up, clockwise).
  const spot = (id: string) => {
    const i = remaining.findIndex((p) => p.id === id);
    return (360 / remaining.length) * i;
  };

  useEffect(() => {
    if (done) return;
    const next = order[picked.length];
    // The last name needs no spin.
    if (remaining.length === 1) {
      const t = setTimeout(() => setPicked((p) => [...p, next]), PAUSE_MS);
      return () => clearTimeout(t);
    }
    const target = spot(next);
    const spinFor = reduce ? 0 : SPIN_MS;
    // Spin at least 3 full turns, then land on the target.
    const t1 = setTimeout(() => {
      setAngle((a) => {
        const base = a - (((a % 360) + 360) % 360);
        return base + 360 * (reduce ? 1 : 4) + target;
      });
    }, 50);
    const t2 = setTimeout(() => setLanded(next), spinFor + 80);
    const t3 = setTimeout(() => {
      setLanded(null);
      setPicked((p) => [...p, next]);
    }, spinFor + 80 + PAUSE_MS);
    return () => [t1, t2, t3].forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per pick
  }, [picked.length]);

  const name = (id: string) => players.find((p) => p.id === id)?.name ?? "?";

  return (
    <div role="dialog" aria-modal="true" aria-label="Spinning for tee order" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 overflow-y-auto bg-surface px-4 py-8">
      <p className="wordmark text-ink-muted">Teeing order</p>
      <div className="relative aspect-square w-full max-w-xs">
        {remaining.map((p) => {
          const a = (spot(p.id) * Math.PI) / 180;
          const hit = landed === p.id;
          return (
            <span
              key={p.id}
              className={`absolute flex min-h-tap -translate-x-1/2 -translate-y-1/2 items-center rounded-control border px-3 font-display font-bold transition-colors ${
                hit ? "border-amber bg-amber text-on-amber" : "border-line bg-surface-raised text-ink"
              }`}
              style={{ left: `${50 + 40 * Math.sin(a)}%`, top: `${50 - 40 * Math.cos(a)}%` }}
            >
              {hit && "★ "}
              {p.name}
            </span>
          );
        })}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `rotate(${angle}deg)`, transition: `transform ${reduce ? 0 : SPIN_MS}ms cubic-bezier(0.15, 0.7, 0.15, 1)` }}
        >
          <TeeIcon id="tee-spin" className="h-1/2 w-auto" />
        </div>
      </div>
      <ol className="flex w-full max-w-xs flex-col gap-2" aria-live="polite">
        {picked.map((id, i) => (
          <li key={id} className="flex min-h-tap items-center gap-3 rounded-control border border-line bg-surface-raised px-3">
            <span className="score w-8 text-ink-muted">{i + 1}</span>
            <span className="heading">{name(id)}</span>
            {i === 0 && <span className="caption text-ink-muted">tees off first</span>}
          </li>
        ))}
      </ol>
      <Button variant="primary" className="w-full max-w-xs" onClick={onDone}>
        {done ? "Let's play" : "Skip to the order"}
      </Button>
    </div>
  );
}

/** The slim white golf tee (see tee-art.tsx). `id` keeps its drawing parts apart from other tees on the page. */
function TeeIcon({ id, className = "" }: { id: string; className?: string }) {
  return <TeeArt id={id} className={className} />;
}

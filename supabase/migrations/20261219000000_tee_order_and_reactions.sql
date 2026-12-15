-- Tee order and reactions.
--  * tee_orders: each foursome's spun teeing order (player ids, first to last).
--  * reactions: emoji on the round's Feed of moments (a birdie, a blow-up, a skin...).
--    A moment is named by a key the app builds from the scores, e.g. "birdie:<player>:7".
--    One row per player per emoji per moment: tapping again takes it back.
-- Phones can read both, live; only the app's server writes, after checking the player pass.

create table if not exists public.tee_orders (
  event_id uuid not null references public.events (id) on delete cascade,
  foursome smallint not null check (foursome >= 1),
  player_ids uuid[] not null check (cardinality(player_ids) between 1 and 8),
  updated_at timestamptz not null default now(),
  primary key (event_id, foursome)
);

create table if not exists public.reactions (
  event_id uuid not null references public.events (id) on delete cascade,
  moment_key text not null check (char_length(moment_key) between 1 and 120),
  player_id uuid not null references public.players (id) on delete cascade,
  emoji text not null check (emoji in ('fire', 'clap', 'laugh', 'skull', 'beer')),
  created_at timestamptz not null default now(),
  primary key (event_id, moment_key, player_id, emoji)
);

alter table public.tee_orders enable row level security;
drop policy if exists "Anyone can read tee orders" on public.tee_orders;
create policy "Anyone can read tee orders" on public.tee_orders for select to anon, authenticated using (true);
revoke all on public.tee_orders from anon, authenticated;
grant select on public.tee_orders to anon, authenticated;

alter table public.reactions enable row level security;
drop policy if exists "Anyone can read reactions" on public.reactions;
create policy "Anyone can read reactions" on public.reactions for select to anon, authenticated using (true);
revoke all on public.reactions from anon, authenticated;
grant select on public.reactions to anon, authenticated;

-- Live updates: a spin or a reaction shows up on every phone right away.
do $$
begin
  if exists (select from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'tee_orders') then
      alter publication supabase_realtime add table public.tee_orders;
    end if;
    if not exists (select from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'reactions') then
      alter publication supabase_realtime add table public.reactions;
    end if;
  end if;
end;
$$;

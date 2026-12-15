-- Hall of Fame: who won the Fiona Cup each year (the Hall of Shame's other half).
-- Holds the years before the app, too. "Finish the round" writes the Cup's line.

create table if not exists public.cup_winners (
  year int primary key check (year between 1990 and 2100),
  player_id uuid references public.players (id) on delete set null,
  player_name text not null check (char_length(btrim(player_name)) between 1 and 40),
  net_to_par int,
  note text check (char_length(note) <= 120)
);

-- Phones can read it; only the app's server can write it.
alter table public.cup_winners enable row level security;
drop policy if exists "Anyone can read the Hall of Fame" on public.cup_winners;
create policy "Anyone can read the Hall of Fame" on public.cup_winners for select to anon, authenticated using (true);
revoke all on public.cup_winners from anon, authenticated;
grant select on public.cup_winners to anon, authenticated;

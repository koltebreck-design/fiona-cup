-- Live Beer Putt updates: the leaderboard's BAR TAB tag (whoever owes the most beers)
-- changes the moment a Beer Putt is saved. Phones still only read.
do $$
begin
  if exists (select from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'beer_putts') then
      alter publication supabase_realtime add table public.beer_putts;
    end if;
    if not exists (select from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'beer_putt_callers') then
      alter publication supabase_realtime add table public.beer_putt_callers;
    end if;
  end if;
end;
$$;

-- Live Closest to the Pin: the leaderboard's SNIPER tag (closest on the most par 3s)
-- changes the moment a group moves the marker. Phones still only read.
do $$
begin
  if exists (select from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'closest_to_pin') then
      alter publication supabase_realtime add table public.closest_to_pin;
    end if;
  end if;
end;
$$;

-- Stage 5: live leaderboard. Supabase Realtime tells every phone the moment a score
-- or the round's status changes. Phones still only READ (the same rules as before).
-- The check keeps this working on a plain Postgres (local tests) that has no Realtime.
do $$
begin
  if exists (select from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'scores') then
      alter publication supabase_realtime add table public.scores;
    end if;
    if not exists (select from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'events') then
      alter publication supabase_realtime add table public.events;
    end if;
  end if;
end;
$$;

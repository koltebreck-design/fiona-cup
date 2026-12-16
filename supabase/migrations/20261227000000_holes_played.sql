-- A round can play all 18 holes, the front 9 (1-9) or the back 9 (10-18), and start on any
-- of them. The course still keeps all 18 holes. Both columns have defaults (18 holes from
-- hole 1), so every existing round and the previous app version keep working.
alter table public.events
  add column if not exists holes_played text not null default 'all'
    check (holes_played in ('all', 'front', 'back')),
  add column if not exists start_hole integer not null default 1
    check (start_hole between 1 and 18);

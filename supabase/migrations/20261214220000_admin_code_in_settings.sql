-- Stage 3: Setup and Players.
-- 1. The admin code now lives in the app's settings on Vercel (ADMIN_CODE), so Setup
--    can be unlocked before the first round exists. The database copy is removed.
-- 2. The highest Handicap Index (54) on the hardest course (slope 155) gives a course
--    handicap of about 74, so the allowed range is widened.

alter table public.event_secrets drop column admin_code;

alter table public.event_players drop constraint event_players_course_handicap_check;
alter table public.event_players
  add constraint event_players_course_handicap_check check (course_handicap between -20 and 80);

-- 3. Two holes can swap stroke indexes in one save: the "each number once" rule is
--    checked when the save finishes, not halfway through.
alter table public.holes drop constraint holes_event_id_stroke_index_key;
alter table public.holes
  add constraint holes_event_id_stroke_index_key unique (event_id, stroke_index) deferrable initially deferred;

-- 4. Players without an index: keep their usual 18-hole score, so their manual
--    handicap (90% of it over par, max 36) can be worked out again if par changes.
alter table public.event_players
  add column usual_score int check (usual_score between 54 and 160);

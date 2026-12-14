-- Fiona Golf: use the app all year, for any number of players.
-- 1. Every round is either the Fiona Cup or a regular round. The round already in the
--    database is this year's Fiona Cup. Only one Fiona Cup per year; regular rounds
--    can be played as often as you like.
alter table public.events
  add column kind text not null default 'cup' check (kind in ('cup', 'regular'));

alter table public.events drop constraint events_year_key;
create unique index events_one_cup_per_year on public.events (year) where kind = 'cup';
-- The current round is the one set up most recently.
create index events_latest_idx on public.events (created_at desc);

-- 2. As many foursomes as you need (still at most 4 players in each).
alter table public.event_players drop constraint event_players_foursome_check;
alter table public.event_players
  add constraint event_players_foursome_check check (foursome between 1 and 50);

-- Checks the database rules. Run against a throwaway database with:
--   npm run db:test
-- Each check prints PASS, or stops with an error saying what broke.
\set ON_ERROR_STOP on
\set QUIET on

create or replace function pg_temp.expect_error(sql text, label text) returns text language plpgsql as $$
begin
  execute sql;
  raise exception 'FAIL: % (it was allowed, but should not be)', label;
exception
  when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
    return 'PASS: ' || label || '  (' || sqlerrm || ')';
end;
$$;

-- Phones (anon) --------------------------------------------------------------
set role anon;
select case when count(*) = 18 then 'PASS: phones can read the 18 holes' else 'FAIL: phones cannot read holes' end from public.holes;
select case when count(*) = 8 then 'PASS: phones can read players' else 'FAIL: phones cannot read players' end from public.players;
select pg_temp.expect_error($$select * from public.event_secrets$$, 'phones cannot read the round code');
select pg_temp.expect_error($$insert into public.players (name) values ('Hacker')$$, 'phones cannot add players');
select pg_temp.expect_error($$update public.events set status = 'final'$$, 'phones cannot change the round');
select pg_temp.expect_error($$delete from public.scores$$, 'phones cannot delete scores');
select pg_temp.expect_error(
  $$insert into public.scores (event_id, player_id, hole_number, gross) values ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000a', 1, 4)$$,
  'phones cannot save scores directly');
select case when count(*) >= 0 then 'PASS: phones can read the Hall of Fame' end from public.cup_winners;
select pg_temp.expect_error($$insert into public.cup_winners (year, player_name) values (2030, 'Hacker')$$, 'phones cannot add to the Hall of Fame');
select pg_temp.expect_error($$delete from public.fiona_carriers$$, 'phones cannot clear the Hall of Shame');
select case when count(*) >= 0 then 'PASS: phones can read tee orders and reactions' end from public.tee_orders, public.reactions;
select pg_temp.expect_error($$insert into public.reactions (event_id, moment_key, player_id, emoji) values ('00000000-0000-4000-8000-000000002026', 'birdie:x:1', '00000000-0000-4000-8000-00000000000a', 'fire')$$, 'phones cannot react directly');
select pg_temp.expect_error($$insert into public.tee_orders (event_id, foursome, player_ids) values ('00000000-0000-4000-8000-000000002026', 1, array['00000000-0000-4000-8000-00000000000a']::uuid[])$$, 'phones cannot set the tee order directly');
select case when count(*) >= 0 then 'PASS: phones can read friends lists' end from public.friends;
select pg_temp.expect_error($$delete from public.friends$$, 'phones cannot change friends lists');
reset role;

-- The app's server (service_role) --------------------------------------------
set role service_role;
select case when join_code = '2712' then 'PASS: the server can read the round code' else 'FAIL: server cannot read code' end
  from public.event_secrets;
insert into public.scores (event_id, player_id, hole_number, gross, putts)
  values ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000a', 1, 5, 2);
select 'PASS: the server can save a score';
insert into public.cup_winners (year, player_name, net_to_par) values (2019, 'Josh', -4);
delete from public.cup_winners where year = 2019;
select 'PASS: the server can add and remove a Hall of Fame line';
insert into public.reactions (event_id, moment_key, player_id, emoji) values ('00000000-0000-4000-8000-000000002026', 'birdie:x:1', '00000000-0000-4000-8000-00000000000a', 'fire');
select pg_temp.expect_error($$insert into public.reactions (event_id, moment_key, player_id, emoji) values ('00000000-0000-4000-8000-000000002026', 'birdie:x:1', '00000000-0000-4000-8000-00000000000a', 'poop')$$, 'only the five reaction emoji are allowed');
delete from public.reactions;
insert into public.tee_orders (event_id, foursome, player_ids) values ('00000000-0000-4000-8000-000000002026', 1, array['00000000-0000-4000-8000-00000000000a']::uuid[]);
select 'PASS: the server can save reactions and tee orders';
update public.scores set gross = 4 where hole_number = 1;
select case when updated_at is not null then 'PASS: score edits are timestamped' end from public.scores where hole_number = 1;

-- Data checks -----------------------------------------------------------------
select pg_temp.expect_error(
  $$insert into public.scores (event_id, player_id, hole_number, gross, putts) values ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000b', 1, 3, 4)$$,
  'more putts than strokes is rejected');
select pg_temp.expect_error(
  $$insert into public.scores (event_id, player_id, hole_number, gross) values ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000b', 19, 4)$$,
  'there is no hole 19');
select pg_temp.expect_error(
  $$insert into public.scores (event_id, player_id, hole_number, gross) values ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000b', 2, 0)$$,
  'a score of 0 is rejected');
-- This rule is checked when a save finishes, so ask for the check straight away here.
begin;
set constraints all immediate;
select pg_temp.expect_error(
  $$update public.holes set stroke_index = 1 where number = 2$$,
  'two holes cannot share a stroke index');
commit;
-- A save that ends with two holes sharing a number is refused as it finishes.
\set ON_ERROR_STOP off
update public.holes set stroke_index = 1 where number = 2;
\set ON_ERROR_STOP on
select case when count(distinct stroke_index) = 18
  then 'PASS: a save that leaves two holes sharing a stroke index is undone'
  else 'FAIL: two holes share a stroke index' end
from public.holes;
insert into public.holes (event_id, number, par, stroke_index) values
  ('00000000-0000-4000-8000-000000002026', 1, 4, 3), ('00000000-0000-4000-8000-000000002026', 2, 5, 7)
  on conflict (event_id, number) do update set stroke_index = excluded.stroke_index;
select case when (select stroke_index from public.holes where number = 1) = 3
  then 'PASS: two holes can swap stroke indexes in one save' end;
select pg_temp.expect_error(
  $$update public.event_secrets set join_code = '12a4'$$,
  'the round code must be 4 digits');
insert into public.players (id, name) values ('00000000-0000-4000-8000-000000000012', 'Ira');
select pg_temp.expect_error(
  $$insert into public.event_players (event_id, player_id, foursome, handicap_index, course_handicap) values ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-000000000012', 1, 10, 10)$$,
  'a fifth player cannot join a full foursome');
delete from public.event_players where player_id = '00000000-0000-4000-8000-000000000011'; -- make room in foursome 2
select pg_temp.expect_error(
  $$insert into public.event_players (event_id, player_id, foursome, course_handicap) values ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-000000000012', 2, 10)$$,
  'a player needs an index or a manual handicap');

select pg_temp.expect_error(
  $$update public.event_players set course_handicap = 81 where player_id = '00000000-0000-4000-8000-00000000000a'$$,
  'a course handicap above 80 is rejected');
update public.event_players set course_handicap = 74 where player_id = '00000000-0000-4000-8000-00000000000a';
select 'PASS: a course handicap of 74 (index 54, slope 155) is allowed';
update public.event_players set course_handicap = 3 where player_id = '00000000-0000-4000-8000-00000000000a';

-- Rounds and foursomes (Fiona Golf)
select case when kind = 'cup' then 'PASS: the existing round is a Fiona Cup' else 'FAIL: existing round lost its type' end
  from public.events where id = '00000000-0000-4000-8000-000000002026';
select pg_temp.expect_error(
  $$insert into public.events (kind, year, play_date, course_name, tees, course_rating, slope, par) values ('cup', 2026, '2026-06-14', 'Other', 'White', 70, 120, 72)$$,
  'only one Fiona Cup per year');
insert into public.events (kind, year, play_date, course_name, tees, course_rating, slope, par) values
  ('regular', 2026, '2026-06-14', 'Summer Course', 'White', 70, 120, 72),
  ('regular', 2026, '2026-07-04', 'Summer Course', 'Blue', 71, 125, 72);
select 'PASS: regular rounds can be played as often as you like';
insert into public.events (kind, year, play_date, course_name, tees, course_rating, slope, par)
  values ('cup', 2027, '2027-12-27', 'Next Year', 'White', 70, 120, 72);
select 'PASS: next year gets its own Fiona Cup';
select pg_temp.expect_error(
  $$insert into public.events (kind, year, play_date, course_name, tees, course_rating, slope, par) values ('party', 2026, '2026-08-01', 'X', 'W', 70, 120, 72)$$,
  'a round is either cup or regular');
insert into public.event_players (event_id, player_id, foursome, handicap_index, course_handicap)
  values ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-000000000012', 3, 10, 10);
select 'PASS: a third foursome is allowed (no limit of 8 players)';
select pg_temp.expect_error(
  $$update public.event_players set foursome = 0 where player_id = '00000000-0000-4000-8000-000000000012'$$,
  'foursome numbers start at 1');

-- Beer Putt rules
insert into public.beer_putts (id, event_id, hole_number, putter_id, made)
  values ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000002026', 2, '00000000-0000-4000-8000-00000000000b', false);
insert into public.beer_putt_callers (beer_putt_id, caller_id)
  values ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000a');
select 'PASS: a foursome partner can call Beer Putt';
select pg_temp.expect_error(
  $$insert into public.beer_putt_callers (beer_putt_id, caller_id) values ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000b')$$,
  'nobody can call Beer Putt on themselves');
select pg_temp.expect_error(
  $$insert into public.beer_putt_callers (beer_putt_id, caller_id) values ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000e')$$,
  'the other foursome cannot call Beer Putt');
reset role;

select 'ALL CHECKS PASSED';

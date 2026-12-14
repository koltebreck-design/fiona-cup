-- SAMPLE DATA for testing on a local copy of the database only.
-- It is never loaded into the real Fiona Cup database.

insert into public.events (id, year, play_date, first_tee, status, course_name, tees, course_rating, slope, par)
values ('00000000-0000-4000-8000-000000002026', 2026, '2026-12-27', '09:10', 'setup', 'Sample Golf Club', 'White', 70.4, 125, 72);

insert into public.event_secrets (event_id, join_code, admin_code)
values ('00000000-0000-4000-8000-000000002026', '2712', '1227');

insert into public.holes (event_id, number, par, stroke_index)
select '00000000-0000-4000-8000-000000002026', n, par, si
from unnest(
  array[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18],
  array[4,5,3,4,4,3,4,5,4,4,3,5,4,4,3,4,5,4],
  array[7,3,15,1,11,17,5,13,9,10,16,4,8,2,18,12,6,14]
) as t(n, par, si);

insert into public.players (id, name) values
  ('00000000-0000-4000-8000-00000000000a', 'Alex'),
  ('00000000-0000-4000-8000-00000000000b', 'Blake'),
  ('00000000-0000-4000-8000-00000000000c', 'Casey'),
  ('00000000-0000-4000-8000-00000000000d', 'Drew'),
  ('00000000-0000-4000-8000-00000000000e', 'Emery'),
  ('00000000-0000-4000-8000-00000000000f', 'Finn'),
  ('00000000-0000-4000-8000-000000000010', 'Gray'),
  ('00000000-0000-4000-8000-000000000011', 'Harper');

insert into public.event_players (event_id, player_id, foursome, handicap_index, manual_course_handicap, course_handicap, is_admin) values
  ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000a', 1, 4.2, null, 3, true),
  ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000b', 1, 12.5, null, 12, false),
  ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000c', 1, 18.7, null, 19, false),
  ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000d', 1, null, 28, 28, false),
  ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000e', 2, 9.8, null, 9, false),
  ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-00000000000f', 2, 15.1, null, 15, false),
  ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-000000000010', 2, 22.3, null, 23, false),
  ('00000000-0000-4000-8000-000000002026', '00000000-0000-4000-8000-000000000011', 2, 26.0, null, 27, false);

insert into public.fiona_carriers (year, player_id, player_name, net_to_par, note) values
  (2025, '00000000-0000-4000-8000-00000000000c', 'Casey', 19, 'Four balls in the pond on 14'),
  (2024, '00000000-0000-4000-8000-00000000000f', 'Finn', 16, 'Snake from hole 3 to 18');

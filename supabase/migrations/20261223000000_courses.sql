-- Courses looked up on GolfCourseAPI (lib/course-api.ts), kept so the next round at the same
-- course loads instantly and doesn't use up a lookup (the free plan allows 35 a day).
-- `data` is the course exactly as GolfCourseAPI sent it: every set of tees with its holes.
--
-- Unlike the other tables, phones can't read this one: GolfCourseAPI's terms let us keep the
-- data for use inside the app, but not offer it to anyone else, and a public read policy
-- would let anyone download it. Only the app's server reads and writes it.

create table if not exists public.courses (
  id text primary key check (id ~ '^[0-9a-z]{8}$'),
  name text not null check (char_length(name) between 1 and 200),
  place text not null default '' check (char_length(place) <= 200),
  data jsonb not null,
  fetched_at timestamptz not null default now(),
  used_at timestamptz not null default now()
);

create index if not exists courses_used_at on public.courses (used_at desc);

alter table public.courses enable row level security;
revoke all on public.courses from anon, authenticated;

-- Fiona Cup: the first version of the database.
--
-- Who can do what:
--   * Every phone (Supabase's "anon" role) can READ rounds, players, scores and side
--     games, so the live leaderboard works for everyone.
--   * No phone can WRITE directly. All saving goes through the app's server, which
--     checks the round code first and then uses the secret server key.
--   * The round code and admin code live in event_secrets, which phones can't read.
--
-- Side game results that are pure math (Skins, Snake, Nassau totals, the Beer Bank
-- balances) are not stored: the app works them out from scores and beer_putts.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Players: the friends, kept from year to year (for the Hall of Shame).
-- ---------------------------------------------------------------------------

create table public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Events: one Fiona Cup round per year, with its course and side game switches.
-- ---------------------------------------------------------------------------

create table public.events (
  id uuid primary key default gen_random_uuid(),
  year int not null unique check (year between 2000 and 2100),
  play_date date not null,
  first_tee time,
  status text not null default 'setup' check (status in ('setup', 'live', 'final')),

  course_name text not null check (char_length(btrim(course_name)) between 1 and 80),
  tees text not null check (char_length(btrim(tees)) between 1 and 30),
  course_rating numeric(4, 1) not null check (course_rating between 50 and 90),
  slope int not null check (slope between 55 and 155),
  par int not null check (par between 54 and 80),

  skins_on boolean not null default true,
  closest_to_pin_on boolean not null default true,
  snake_on boolean not null default true,
  nassau_on boolean not null default false,
  beer_putt_on boolean not null default true,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- Codes are kept apart so phones can never read them.
create table public.event_secrets (
  event_id uuid primary key references public.events (id) on delete cascade,
  join_code text not null check (join_code ~ '^[0-9]{4}$'),
  admin_code text not null check (admin_code ~ '^[0-9]{4,8}$')
);

-- ---------------------------------------------------------------------------
-- Holes: par and stroke index (1 = hardest) for each of the 18 holes.
-- ---------------------------------------------------------------------------

create table public.holes (
  event_id uuid not null references public.events (id) on delete cascade,
  number int not null check (number between 1 and 18),
  par int not null check (par between 3 and 6),
  stroke_index int not null check (stroke_index between 1 and 18),
  primary key (event_id, number),
  unique (event_id, stroke_index)
);

-- ---------------------------------------------------------------------------
-- Event players: who is playing this year, in which foursome, with which handicap.
-- ---------------------------------------------------------------------------

create table public.event_players (
  event_id uuid not null references public.events (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete restrict,
  foursome smallint not null check (foursome in (1, 2)),
  -- Either a Handicap Index, or a manual course handicap for players without one.
  handicap_index numeric(3, 1) check (handicap_index between -10 and 54),
  manual_course_handicap int check (manual_course_handicap between 0 and 36),
  -- Worked out by the app from the index (or the manual number) and the course.
  course_handicap int not null check (course_handicap between -10 and 60),
  nassau_team char(1) check (nassau_team in ('A', 'B')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (event_id, player_id),
  check (handicap_index is not null or manual_course_handicap is not null)
);

create index event_players_player_idx on public.event_players (player_id);

-- At most 4 players per foursome.
create or replace function public.check_foursome_size()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    select count(*) from public.event_players
    where event_id = new.event_id and foursome = new.foursome and player_id <> new.player_id
  ) >= 4 then
    raise exception 'Foursome % is already full', new.foursome;
  end if;
  return new;
end;
$$;

create trigger event_players_foursome_size
  before insert or update of foursome on public.event_players
  for each row execute function public.check_foursome_size();

-- ---------------------------------------------------------------------------
-- Scores: one row per player per hole.
-- ---------------------------------------------------------------------------

create table public.scores (
  event_id uuid not null,
  player_id uuid not null,
  hole_number int not null,
  gross int not null check (gross between 1 and 15),
  putts int check (putts between 0 and 10),
  updated_at timestamptz not null default now(),
  primary key (event_id, player_id, hole_number),
  foreign key (event_id, player_id) references public.event_players (event_id, player_id) on delete cascade,
  foreign key (event_id, hole_number) references public.holes (event_id, number) on delete cascade,
  -- You can't take more putts than strokes.
  check (putts is null or putts <= gross)
);

create trigger scores_updated_at
  before update on public.scores
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Closest to the Pin: one winner per par 3 (empty until someone wins it).
-- ---------------------------------------------------------------------------

create table public.closest_to_pin (
  event_id uuid not null,
  hole_number int not null,
  player_id uuid,
  distance text check (char_length(distance) <= 20),
  updated_at timestamptz not null default now(),
  primary key (event_id, hole_number),
  foreign key (event_id, hole_number) references public.holes (event_id, number) on delete cascade,
  foreign key (event_id, player_id) references public.event_players (event_id, player_id) on delete cascade
);

create trigger closest_to_pin_updated_at
  before update on public.closest_to_pin
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Beer Putt: who putted, who called it, and whether it went in (2 strokes or fewer).
-- Never touches golf scores.
-- ---------------------------------------------------------------------------

create table public.beer_putts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  hole_number int not null,
  putter_id uuid not null,
  made boolean not null,
  created_at timestamptz not null default now(),
  foreign key (event_id, hole_number) references public.holes (event_id, number) on delete cascade,
  foreign key (event_id, putter_id) references public.event_players (event_id, player_id) on delete cascade
);

create index beer_putts_event_idx on public.beer_putts (event_id);

create table public.beer_putt_callers (
  beer_putt_id uuid not null references public.beer_putts (id) on delete cascade,
  caller_id uuid not null references public.players (id) on delete cascade,
  primary key (beer_putt_id, caller_id)
);

-- A caller must be someone else in the putter's foursome.
create or replace function public.check_beer_putt_caller()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  bp public.beer_putts;
  putter_foursome smallint;
  caller_foursome smallint;
begin
  select * into bp from public.beer_putts where id = new.beer_putt_id;
  if new.caller_id = bp.putter_id then
    raise exception 'A player cannot call Beer Putt on themselves';
  end if;
  select foursome into putter_foursome from public.event_players
    where event_id = bp.event_id and player_id = bp.putter_id;
  select foursome into caller_foursome from public.event_players
    where event_id = bp.event_id and player_id = new.caller_id;
  if caller_foursome is null or caller_foursome <> putter_foursome then
    raise exception 'Beer Putt callers must be in the same foursome as the putter';
  end if;
  return new;
end;
$$;

create trigger beer_putt_callers_check
  before insert or update on public.beer_putt_callers
  for each row execute function public.check_beer_putt_caller();

-- ---------------------------------------------------------------------------
-- Hall of Shame: who carried Fiona each year. Holds the years before the app, too.
-- ---------------------------------------------------------------------------

create table public.fiona_carriers (
  year int primary key check (year between 1990 and 2100),
  player_id uuid references public.players (id) on delete set null,
  player_name text not null check (char_length(btrim(player_name)) between 1 and 40),
  net_to_par int,
  note text check (char_length(note) <= 120)
);

-- ---------------------------------------------------------------------------
-- Security: phones can read everything except codes, and write nothing.
-- ---------------------------------------------------------------------------

alter table public.players enable row level security;
alter table public.events enable row level security;
alter table public.event_secrets enable row level security;
alter table public.holes enable row level security;
alter table public.event_players enable row level security;
alter table public.scores enable row level security;
alter table public.closest_to_pin enable row level security;
alter table public.beer_putts enable row level security;
alter table public.beer_putt_callers enable row level security;
alter table public.fiona_carriers enable row level security;

create policy "Anyone can read players" on public.players for select to anon, authenticated using (true);
create policy "Anyone can read events" on public.events for select to anon, authenticated using (true);
create policy "Anyone can read holes" on public.holes for select to anon, authenticated using (true);
create policy "Anyone can read event players" on public.event_players for select to anon, authenticated using (true);
create policy "Anyone can read scores" on public.scores for select to anon, authenticated using (true);
create policy "Anyone can read closest to the pin" on public.closest_to_pin for select to anon, authenticated using (true);
create policy "Anyone can read beer putts" on public.beer_putts for select to anon, authenticated using (true);
create policy "Anyone can read beer putt callers" on public.beer_putt_callers for select to anon, authenticated using (true);
create policy "Anyone can read the Hall of Shame" on public.fiona_carriers for select to anon, authenticated using (true);
-- event_secrets has no policy on purpose: only the server key can read it.

-- Belt and braces: phones get read-only table access, and nothing at all on secrets.
revoke all on all tables in schema public from anon, authenticated;
grant select on
  public.players, public.events, public.holes, public.event_players, public.scores,
  public.closest_to_pin, public.beer_putts, public.beer_putt_callers, public.fiona_carriers
  to anon, authenticated;
revoke execute on all functions in schema public from anon, authenticated, public;

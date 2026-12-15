-- Friends: one tap adds someone to your friends list, no approval needed (for now, while
-- it's just the group testing). One row per "I added them"; it's one-way, like a star.
-- Friends show up first on Players, so starting a round can add them in one go.
-- Phones can read it (profiles are public too); only the app's server writes, after
-- checking who is signed in.

create table if not exists public.friends (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, friend_id),
  check (profile_id <> friend_id)
);

alter table public.friends enable row level security;
drop policy if exists "Anyone can read friends" on public.friends;
create policy "Anyone can read friends" on public.friends for select to anon, authenticated using (true);
revoke all on public.friends from anon, authenticated;
grant select on public.friends to anon, authenticated;

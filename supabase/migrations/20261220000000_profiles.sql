-- Profiles: one per person who signs in with their email. The email itself stays in
-- Supabase's private auth tables; this table holds only what friends see.
-- player_id links the profile to their name in rounds, for their round history.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  nickname text check (char_length(nickname) <= 24),
  handicap_index numeric(3, 1) check (handicap_index between -10 and 54),
  color text not null default 'teal'
    check (color in ('teal', 'green', 'mint', 'sky', 'violet', 'orange', 'gold', 'silver')),
  photo_path text check (char_length(photo_path) <= 200),
  player_id uuid unique references public.players (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Phones can read it; only the app's server can write it.
alter table public.profiles enable row level security;
drop policy if exists "Anyone can read profiles" on public.profiles;
create policy "Anyone can read profiles" on public.profiles for select to anon, authenticated using (true);
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;

-- Profile photos: a public folder (friends see them), small JPEGs only. Uploads go
-- through the app's server, never straight from a phone.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

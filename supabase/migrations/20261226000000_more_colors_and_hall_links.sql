-- More ring colors for profiles (bold, metallic and gradient ones), and a direct link from a
-- Hall of Fame or Shame year to the person's profile, set by the admin. The older app keeps
-- working: it never writes the new colors and ignores the new columns.

alter table public.profiles drop constraint if exists profiles_color_check;
alter table public.profiles add constraint profiles_color_check check (color in (
  'teal', 'green', 'mint', 'sky', 'violet', 'orange', 'gold', 'silver',
  'pink', 'chartreuse', 'red',
  'chrome', 'gold-leaf', 'bronze',
  'aqua', 'sunset', 'aurora'
));

alter table public.cup_winners add column if not exists profile_id uuid references public.profiles (id) on delete set null;
alter table public.fiona_carriers add column if not exists profile_id uuid references public.profiles (id) on delete set null;

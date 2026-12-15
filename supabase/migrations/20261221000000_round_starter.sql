-- Who set up each round, when they were signed in, so they can delete it from any phone.
-- (A phone that sets up a round also keeps a signed note, for people who aren't signed in.)
alter table public.events
  add column if not exists created_by uuid references auth.users (id) on delete set null;

-- Each hole's length in yards, for the tees the round is played from. Blank when the
-- course was typed in by hand (the Score screen shows a dash). The previous app version
-- never reads it, so it keeps working.
alter table public.holes
  add column if not exists yards integer
    check (yards is null or yards between 1 and 999);

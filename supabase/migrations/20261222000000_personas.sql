-- Personas: who you are on the course (see lib/personas.ts). Blank means none picked.
alter table public.profiles
  add column if not exists persona text
    check (persona in ('long-ball', 'grinder', 'sandbagger', 'chaos-agent', 'grip-it-and-sip-it',
                       'mulligan-merchant', 'hall-pass', 'big-swing-energy', 'ball-hunter'));

-- Only needed if you already ran the older schema.sql. Safe to run twice.
alter table public.play_history add column if not exists channel text;
alter table public.play_history add column if not exists thumbnail text;

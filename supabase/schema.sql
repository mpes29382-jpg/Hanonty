-- Run in Supabase: SQL Editor > New query > paste all > Run.
create table public.profiles(id uuid primary key references auth.users on delete cascade, display_name text not null default 'Hanonty♥️', birthday date not null default '2007-12-23', avatar_url text, created_at timestamptz default now());
create table public.admin_users(user_id uuid primary key references auth.users on delete cascade);
create table public.letters(id uuid primary key default gen_random_uuid(), title text not null, body text not null, is_secret boolean default false, created_at timestamptz default now());
create table public.memories(id uuid primary key default gen_random_uuid(), caption text, taken_on date, media_path text not null, media_type text check(media_type in('image','video')), created_at timestamptz default now());
create table public.favorites(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, video_id text not null, title text, channel text, thumbnail text, unique(user_id,video_id));
create table public.play_history(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, video_id text not null, title text, channel text, thumbnail text, played_at timestamptz default now());
create table public.preferences(user_id uuid primary key default auth.uid() references auth.users on delete cascade, theme text default 'light', volume int default 70);

create function public.is_admin() returns boolean language sql security definer set search_path=public stable as $$ select exists(select 1 from public.admin_users where user_id=auth.uid()) $$;
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id) values(new.id); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security; alter table public.admin_users enable row level security; alter table public.letters enable row level security;
alter table public.memories enable row level security; alter table public.favorites enable row level security; alter table public.play_history enable row level security; alter table public.preferences enable row level security;

create policy "own profile read" on public.profiles for select using(id=auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using(id=auth.uid()) with check(id=auth.uid());
-- admin_users: RLS on, no policies = nobody can read or write from the app. Add the owner via SQL Editor only.
create policy "letters read" on public.letters for select to authenticated using(true);
create policy "letters admin write" on public.letters for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "memories read" on public.memories for select to authenticated using(true);
create policy "memories admin write" on public.memories for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "favorites own" on public.favorites for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "history own" on public.play_history for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "prefs own" on public.preferences for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());

insert into storage.buckets(id,name,public) values('memories','memories',false) on conflict do nothing;
create policy "memories files read" on storage.objects for select to authenticated using(bucket_id='memories');
create policy "memories files admin write" on storage.objects for insert to authenticated with check(bucket_id='memories' and public.is_admin());
create policy "memories files admin delete" on storage.objects for delete to authenticated using(bucket_id='memories' and public.is_admin());
-- After YOUR account exists, make yourself admin (replace the email):
-- insert into public.admin_users select id from auth.users where email='YOUR-EMAIL';

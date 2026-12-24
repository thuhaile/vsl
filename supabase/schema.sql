-- VLSS app data and security setup. Run in the Supabase SQL Editor.
-- The React app stores the full league payload (league, teams/rosters, fixtures,
-- scores, and YouTube stream links) as one JSONB document in league_state.
-- Email/password credentials are managed by Supabase Auth (auth.users); this
-- schema intentionally does not create or store password fields.

create table if not exists public.league_state (
  id text primary key default 'vlss' check (id = 'vlss'),
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

-- Add metadata columns when applying this script to an earlier league_state table.
alter table public.league_state add column if not exists created_at timestamptz not null default now();
alter table public.league_state add column if not exists updated_at timestamptz not null default now();
alter table public.league_state add column if not exists updated_by uuid references auth.users(id) on delete set null;

-- Ensure updated_at and updated_by are maintained even if clients omit them.
create or replace function public.set_vlss_league_state_metadata()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

drop trigger if exists set_vlss_league_state_metadata on public.league_state;
create trigger set_vlss_league_state_metadata
before insert or update on public.league_state
for each row execute function public.set_vlss_league_state_metadata();

-- A separate allow-list means an authenticated account is not automatically an admin.
create table if not exists public.league_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- SECURITY DEFINER permits policies to check the private allow-list without granting
-- browser clients direct read access to league_admins.
create or replace function public.is_vlss_league_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.league_admins admins
    where admins.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_vlss_league_admin() from public, anon;
grant execute on function public.is_vlss_league_admin() to authenticated;

alter table public.league_state enable row level security;
alter table public.league_admins enable row level security;
revoke all on table public.league_state from anon, authenticated;
grant select on table public.league_state to anon, authenticated;
grant insert, update, delete on table public.league_state to authenticated;

-- Everyone can read the current schedule, standings, scores, and stream links.
drop policy if exists "League state is readable by everyone" on public.league_state;
create policy "League state is readable by everyone"
  on public.league_state for select
  to anon, authenticated
  using (true);

-- Only explicitly listed administrator accounts can modify the league state.
drop policy if exists "League state can be managed by admins" on public.league_state;
create policy "League state can be managed by admins"
  on public.league_state for all
  to authenticated
  using ((select public.is_vlss_league_admin()))
  with check ((select public.is_vlss_league_admin()));

-- Admin membership can only be managed by SQL/project owners, not the browser API.
revoke all on table public.league_admins from anon, authenticated;

-- Realtime notifies connected clients when the single league document changes.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'league_state'
  ) then
    alter publication supabase_realtime add table public.league_state;
  end if;
end;
$$;

-- Player portrait uploads are optional; direct image URLs also work in the app.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('player-portraits', 'player-portraits', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-logos', 'team-logos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Re-running this setup script safely replaces its storage policies.
drop policy if exists "Player portraits are publicly viewable" on storage.objects;
create policy "Player portraits are publicly viewable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'player-portraits');

drop policy if exists "Admins can upload player portraits" on storage.objects;
create policy "Admins can upload player portraits"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'player-portraits'
    and (select public.is_vlss_league_admin())
  );

drop policy if exists "Admins can update player portraits" on storage.objects;
create policy "Admins can update player portraits"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'player-portraits'
    and (select public.is_vlss_league_admin())
  )
  with check (
    bucket_id = 'player-portraits'
    and (select public.is_vlss_league_admin())
  );

drop policy if exists "Admins can delete player portraits" on storage.objects;
create policy "Admins can delete player portraits"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'player-portraits'
    and (select public.is_vlss_league_admin())
  );

drop policy if exists "Team logos are publicly viewable" on storage.objects;
create policy "Team logos are publicly viewable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'team-logos');

drop policy if exists "Admins can upload team logos" on storage.objects;
create policy "Admins can upload team logos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'team-logos'
    and (select public.is_vlss_league_admin())
  );

drop policy if exists "Admins can update team logos" on storage.objects;
create policy "Admins can update team logos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'team-logos'
    and (select public.is_vlss_league_admin())
  )
  with check (
    bucket_id = 'team-logos'
    and (select public.is_vlss_league_admin())
  );

drop policy if exists "Admins can delete team logos" on storage.objects;
create policy "Admins can delete team logos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'team-logos'
    and (select public.is_vlss_league_admin())
  );

-- First create the account under Supabase Dashboard > Authentication > Users.
-- Then run this block to authorize that account to manage VLSS. Change the email
-- to the exact email used for the Auth account. Passwords are never needed here.
do $$
declare
  enrolled_rows integer;
begin
  insert into public.league_admins (user_id)
  select id from auth.users where lower(email) = lower('thuhaile@gmail.com')
  on conflict (user_id) do nothing;

  get diagnostics enrolled_rows = row_count;
  if enrolled_rows = 0 and not exists (
    select 1 from public.league_admins admins
    join auth.users users on users.id = admins.user_id
    where lower(users.email) = lower('thuhaile@gmail.com')
  ) then
    raise notice 'No Supabase Auth account found for thuhaile@gmail.com. Create the account first, then rerun this block to enroll it.';
  end if;
end;
$$;

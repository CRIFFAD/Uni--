-- Uni𝕏 admin setup — paste into Supabase → SQL Editor → Run (safe to run more than once)

-- 1) Roles: add 'vendor' (your nav already treats vendors as sellers)
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('student','vendor','staff','admin'));

-- 2) Ban columns
alter table public.profiles add column if not exists banned boolean not null default false;
alter table public.profiles add column if not exists banned_at timestamptz;
alter table public.profiles add column if not exists ban_reason text;

-- 3) Helpers
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and not banned);
$$;

create or replace function public.is_banned() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select banned from public.profiles where id = auth.uid()), false);
$$;

-- 4) Only admins may change role/ban fields — and never on their own row
--    (so an admin can't lock themselves out or ban themselves).
create or replace function public.prevent_role_self_escalation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and (not public.is_admin() or NEW.id = auth.uid()) then
    NEW.role := OLD.role;
    NEW.banned := OLD.banned;
    NEW.banned_at := OLD.banned_at;
    NEW.ban_reason := OLD.ban_reason;
  end if;
  return NEW;
end;
$$;

-- 5) Admins can edit any profile, and delete any listing or post
drop policy if exists "admins can update any profile" on public.profiles;
create policy "admins can update any profile" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins can delete listings" on public.listings;
create policy "admins can delete listings" on public.listings
  for delete using (public.is_admin());

drop policy if exists "admins can delete posts" on public.posts;
create policy "admins can delete posts" on public.posts
  for delete using (public.is_admin());

-- 6) Banned accounts become read-only at the database level (restrictive = always applies)
do $$
declare t text;
begin
  foreach t in array array['listings','posts','threads','messages','event_rsvps'] loop
    execute format('drop policy if exists "banned cannot insert" on public.%I', t);
    execute format('create policy "banned cannot insert" on public.%I as restrictive for insert with check (not public.is_banned())', t);
    execute format('drop policy if exists "banned cannot update" on public.%I', t);
    execute format('create policy "banned cannot update" on public.%I as restrictive for update using (not public.is_banned())', t);
  end loop;
end $$;

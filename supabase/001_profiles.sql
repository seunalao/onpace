-- Onpace step 2: the profiles table.
-- Paste all of this into Supabase > SQL Editor > New query, then click Run.
-- Safe to run more than once.

-- One row per person. "id" is the same id Supabase Auth gives the account.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null,
  timezone text not null default 'Africa/Lagos',
  usage_mode text not null default 'individual'
    check (usage_mode in ('individual', 'group')),
  created_at timestamptz not null default now()
);

-- Row Level Security: nobody can read or change a row unless a policy allows it.
alter table public.profiles enable row level security;

drop policy if exists "Read my own profile" on public.profiles;
create policy "Read my own profile" on public.profiles
  for select using ((select auth.uid()) = id);

drop policy if exists "Update my own profile" on public.profiles;
create policy "Update my own profile" on public.profiles
  for update using ((select auth.uid()) = id);

-- When someone signs up, copy their name, email, time zone and
-- Individual/Group choice into a new profiles row automatically.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name, email, timezone, usage_mode)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'timezone', 'Africa/Lagos'),
    case when new.raw_user_meta_data ->> 'usage_mode' = 'group' then 'group' else 'individual' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

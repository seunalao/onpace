-- Onpace steps 3 to 8: groups, goals, check-ins, cheers and reminders.
-- Run 001_profiles.sql first. Then paste all of this into
-- Supabase > SQL Editor > New query, and click Run. Safe to run more than once.

---------------------------------------------------------------------------
-- 1. Tables
---------------------------------------------------------------------------

-- A group, such as your family. Named by whoever creates it.
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  members_can_view boolean not null default true,  -- members can see each other's goals
  shared_goals boolean not null default true,      -- the group can have shared goals
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Who is in a group. An invite is a row with an email and no user yet.
create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  invited_email text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  status text not null default 'invited' check (status in ('invited', 'joined')),
  -- Each person decides if the group can see their personal goals.
  shares_goals boolean not null default true,
  created_at timestamptz not null default now(),
  unique (group_id, invited_email)
);
-- A person can be in one group at a time (keeps things simple for now).
create unique index if not exists group_members_one_group_per_user
  on public.group_members (user_id) where user_id is not null;

-- A goal. Personal goals have an owner. Group goals have owner_user_id empty.
-- The goal's tiny habit lives on the goal itself (habit_title, habit_frequency,
-- habit_times, habit_stack, two_minute_version) so there is one less table.
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references public.profiles (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  type text not null check (type in ('amount', 'count', 'habit', 'milestones')),
  area text not null default 'Other',
  target_value numeric not null default 0,
  unit text not null default '',
  start_date date not null default current_date,
  deadline date not null,
  identity_statement text not null default '',
  habit_title text not null default '',
  habit_frequency text not null default 'daily' check (habit_frequency in ('daily', 'weekly')),
  habit_times int not null default 1 check (habit_times between 1 and 7),
  habit_stack text not null default '',
  two_minute_version text not null default '',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  check (owner_user_id is not null or group_id is not null),
  check (deadline > start_date)
);

-- Weekly tasks the user writes (for example "Topic 24: Evaluating LLM apps").
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  week_start date not null,
  title text not null,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  title text not null,
  due_date date not null,
  done_at timestamptz
);

-- Every bit of logged progress.
-- kind 'habit': you did the tiny habit on that date (value 1).
-- kind 'progress': an amount saved or a count done (value is the number).
create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('habit', 'progress')),
  date date not null,
  value numeric not null default 1,
  note text not null default '',
  task_id uuid references public.tasks (id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index if not exists check_ins_one_habit_per_day
  on public.check_ins (goal_id, user_id, date) where kind = 'habit';

create table if not exists public.cheers (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles (id) on delete cascade,
  to_user_id uuid not null references public.profiles (id) on delete cascade,
  goal_id uuid references public.goals (id) on delete set null,
  kind text not null check (kind in ('cheer', 'nudge')),
  created_at timestamptz not null default now()
);

create table if not exists public.notification_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email text not null,
  daily boolean not null default true,
  weekly boolean not null default true,
  monthly boolean not null default false,
  quarterly boolean not null default false,
  daily_hour int not null default 6,
  weekly_day int not null default 0 check (weekly_day between 0 and 6), -- 0 = Sunday
  include_steps boolean not null default true,
  include_pace boolean not null default true,
  include_alerts boolean not null default true,
  include_group boolean not null default true
);

-- One row per email sent, so the daily job never sends the same email twice.
create table if not exists public.email_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  sent_on date not null,
  sent_at timestamptz not null default now(),
  unique (user_id, kind, sent_on)
);

---------------------------------------------------------------------------
-- 2. Helper functions used by the privacy rules
-- (security definer = they can look at group_members without looping
-- through the privacy rules themselves)
---------------------------------------------------------------------------

create or replace function public.my_group_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select group_id from public.group_members
  where user_id = (select auth.uid()) and status = 'joined'
  limit 1
$$;

create or replace function public.is_group_admin(gid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = (select auth.uid())
      and status = 'joined' and role = 'admin'
  )
$$;

-- Can I see this person's personal goals? Yes if it is me, or if we are in
-- the same group, the group allows it, and they chose to share.
create or replace function public.can_view_user(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select target = (select auth.uid()) or exists (
    select 1
    from public.group_members me
    join public.group_members them on them.group_id = me.group_id
    join public.groups g on g.id = me.group_id
    where me.user_id = (select auth.uid()) and me.status = 'joined'
      and them.user_id = target and them.status = 'joined'
      and g.members_can_view and them.shares_goals
  )
$$;

-- Can I log progress on this goal? My own goals, and my group's goals.
create or replace function public.can_check_in(gid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.goals g
    where g.id = gid and (
      g.owner_user_id = (select auth.uid())
      or (g.owner_user_id is null and g.group_id = public.my_group_id())
    )
  )
$$;

-- Can I change this goal? Only its owner. For a group goal, whoever
-- created it or a group admin.
create or replace function public.can_edit_goal(gid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.goals g
    where g.id = gid and (
      g.owner_user_id = (select auth.uid())
      or (g.owner_user_id is null and g.group_id = public.my_group_id()
          and (g.created_by = (select auth.uid()) or public.is_group_admin(g.group_id)))
    )
  )
$$;

-- Creates a group with me as its admin.
create or replace function public.create_group(
  group_name text, can_view boolean, shared boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  gid uuid;
  my_email text;
begin
  if public.my_group_id() is not null then
    raise exception 'You are already in a group';
  end if;
  select email into my_email from public.profiles where id = (select auth.uid());
  insert into public.groups (name, members_can_view, shared_goals, created_by)
  values (trim(group_name), can_view, shared, (select auth.uid()))
  returning id into gid;
  insert into public.group_members (group_id, user_id, invited_email, role, status)
  values (gid, (select auth.uid()), lower(my_email), 'admin', 'joined');
  return gid;
end;
$$;

-- Joins any group that invited my email address.
create or replace function public.accept_invites()
returns void language plpgsql security definer set search_path = '' as $$
declare
  my_email text;
  invite_id uuid;
begin
  if public.my_group_id() is not null then return; end if;
  select lower(email) into my_email from public.profiles where id = (select auth.uid());
  select id into invite_id from public.group_members
  where invited_email = my_email and user_id is null and status = 'invited'
  order by created_at limit 1;
  if invite_id is not null then
    update public.group_members
    set user_id = (select auth.uid()), status = 'joined'
    where id = invite_id;
  end if;
end;
$$;

---------------------------------------------------------------------------
-- 3. Privacy rules (Row Level Security)
---------------------------------------------------------------------------

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.goals enable row level security;
alter table public.tasks enable row level security;
alter table public.milestones enable row level security;
alter table public.check_ins enable row level security;
alter table public.cheers enable row level security;
alter table public.notification_settings enable row level security;
alter table public.email_log enable row level security; -- no policies: only the daily job can use it

-- Profiles: also let group members see each other's name.
drop policy if exists "Read group members' profiles" on public.profiles;
create policy "Read group members' profiles" on public.profiles for select using (
  exists (
    select 1 from public.group_members m
    where m.user_id = profiles.id and m.group_id = public.my_group_id()
  )
);

drop policy if exists "Members read their group" on public.groups;
create policy "Members read their group" on public.groups for select
  using (id = public.my_group_id());
drop policy if exists "Admins update their group" on public.groups;
create policy "Admins update their group" on public.groups for update
  using (public.is_group_admin(id));

drop policy if exists "Members read the member list" on public.group_members;
create policy "Members read the member list" on public.group_members for select
  using (group_id = public.my_group_id() or user_id = (select auth.uid()));
drop policy if exists "Admins invite" on public.group_members;
create policy "Admins invite" on public.group_members for insert
  with check (public.is_group_admin(group_id) and user_id is null and status = 'invited' and role = 'member');
drop policy if exists "Admins remove, members leave" on public.group_members;
create policy "Admins remove, members leave" on public.group_members for delete
  using ((public.is_group_admin(group_id) and role <> 'admin') or user_id = (select auth.uid()));
drop policy if exists "Members change their own sharing" on public.group_members;
create policy "Members change their own sharing" on public.group_members for update
  using (user_id = (select auth.uid()));

drop policy if exists "Read goals I am allowed to see" on public.goals;
create policy "Read goals I am allowed to see" on public.goals for select using (
  (owner_user_id is not null and public.can_view_user(owner_user_id))
  or (owner_user_id is null and group_id = public.my_group_id())
);
drop policy if exists "Create my goals and group goals" on public.goals;
create policy "Create my goals and group goals" on public.goals for insert with check (
  created_by = (select auth.uid()) and (
    owner_user_id = (select auth.uid())
    or (owner_user_id is null and group_id = public.my_group_id()
        and exists (select 1 from public.groups g where g.id = group_id and g.shared_goals))
  )
);
drop policy if exists "Owners change goals" on public.goals;
create policy "Owners change goals" on public.goals for update using (public.can_edit_goal(id));
drop policy if exists "Owners delete goals" on public.goals;
create policy "Owners delete goals" on public.goals for delete using (public.can_edit_goal(id));

-- Tasks, milestones, check-ins: you can see them if you can see the goal.
drop policy if exists "Read tasks" on public.tasks;
create policy "Read tasks" on public.tasks for select
  using (exists (select 1 from public.goals g where g.id = goal_id));
drop policy if exists "Write tasks" on public.tasks;
create policy "Write tasks" on public.tasks for all
  using (public.can_check_in(goal_id)) with check (public.can_check_in(goal_id));

drop policy if exists "Read milestones" on public.milestones;
create policy "Read milestones" on public.milestones for select
  using (exists (select 1 from public.goals g where g.id = goal_id));
drop policy if exists "Write milestones" on public.milestones;
create policy "Write milestones" on public.milestones for all
  using (public.can_check_in(goal_id)) with check (public.can_check_in(goal_id));

drop policy if exists "Read check-ins" on public.check_ins;
create policy "Read check-ins" on public.check_ins for select
  using (exists (select 1 from public.goals g where g.id = goal_id));
drop policy if exists "Add my check-ins" on public.check_ins;
create policy "Add my check-ins" on public.check_ins for insert
  with check (user_id = (select auth.uid()) and public.can_check_in(goal_id));
drop policy if exists "Remove my check-ins" on public.check_ins;
create policy "Remove my check-ins" on public.check_ins for delete
  using (user_id = (select auth.uid()));

drop policy if exists "Read my cheers" on public.cheers;
create policy "Read my cheers" on public.cheers for select
  using (to_user_id = (select auth.uid()) or from_user_id = (select auth.uid()));
drop policy if exists "Cheer my group" on public.cheers;
create policy "Cheer my group" on public.cheers for insert with check (
  from_user_id = (select auth.uid()) and to_user_id <> (select auth.uid())
  and exists (
    select 1 from public.group_members m
    where m.user_id = to_user_id and m.status = 'joined' and m.group_id = public.my_group_id()
  )
);

drop policy if exists "My reminder settings" on public.notification_settings;
create policy "My reminder settings" on public.notification_settings for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

---------------------------------------------------------------------------
-- 4. New sign ups also get default reminder settings
---------------------------------------------------------------------------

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
  insert into public.notification_settings (user_id, email)
  values (new.id, new.email)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

-- Anyone who signed up before this file was run gets settings too.
insert into public.notification_settings (user_id, email)
select id, email from public.profiles
on conflict (user_id) do nothing;

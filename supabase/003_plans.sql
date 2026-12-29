-- Onpace: yearly plans. Run after 002. Safe to run more than once.
-- Adds: roadmap items (quarterly and monthly), planned checkpoints,
-- a weekly checklist that resets every week, and a weekly rhythm.

---------------------------------------------------------------------------
-- 1. Milestones become roadmap items
---------------------------------------------------------------------------
-- A roadmap item can belong to a goal, or just to a person
-- (for example "Set my priorities for 2028").
alter table public.milestones alter column goal_id drop not null;
alter table public.milestones add column if not exists owner_user_id uuid references public.profiles (id) on delete cascade;
-- 'quarter' or 'month' says where it shows on the roadmap.
alter table public.milestones add column if not exists period text check (period in ('quarter', 'month'));
-- A checkpoint: "have this much by the due date" (for amount and count goals).
alter table public.milestones add column if not exists target_value numeric;
alter table public.milestones add column if not exists position int not null default 0;
alter table public.milestones drop constraint if exists milestones_has_owner;
alter table public.milestones add constraint milestones_has_owner check (goal_id is not null or owner_user_id is not null);

drop policy if exists "Read milestones" on public.milestones;
create policy "Read milestones" on public.milestones for select using (
  (goal_id is not null and exists (select 1 from public.goals g where g.id = goal_id))
  or (goal_id is null and public.can_view_user(owner_user_id))
);
drop policy if exists "Write milestones" on public.milestones;
create policy "Write milestones" on public.milestones for all using (
  (goal_id is not null and public.can_check_in(goal_id))
  or (goal_id is null and owner_user_id = (select auth.uid()))
) with check (
  (goal_id is not null and public.can_check_in(goal_id))
  or (goal_id is null and owner_user_id = (select auth.uid()))
);

---------------------------------------------------------------------------
-- 2. Weekly checklist (the Sunday review). Ticks are kept per week,
-- so a new week starts empty and old weeks stay as history.
---------------------------------------------------------------------------
create table if not exists public.weekly_checks (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  position int not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.weekly_check_marks (
  check_id uuid not null references public.weekly_checks (id) on delete cascade,
  week_start date not null, -- the Monday of that week
  created_at timestamptz not null default now(),
  primary key (check_id, week_start)
);

alter table public.weekly_checks enable row level security;
alter table public.weekly_check_marks enable row level security;

drop policy if exists "Read weekly checks" on public.weekly_checks;
create policy "Read weekly checks" on public.weekly_checks for select
  using (public.can_view_user(owner_user_id));
drop policy if exists "Write my weekly checks" on public.weekly_checks;
create policy "Write my weekly checks" on public.weekly_checks for all
  using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));

drop policy if exists "Read weekly marks" on public.weekly_check_marks;
create policy "Read weekly marks" on public.weekly_check_marks for select
  using (exists (select 1 from public.weekly_checks c where c.id = check_id));
drop policy if exists "Write my weekly marks" on public.weekly_check_marks;
create policy "Write my weekly marks" on public.weekly_check_marks for all using (
  exists (select 1 from public.weekly_checks c where c.id = check_id and c.owner_user_id = (select auth.uid()))
) with check (
  exists (select 1 from public.weekly_checks c where c.id = check_id and c.owner_user_id = (select auth.uid()))
);

---------------------------------------------------------------------------
-- 3. Weekly rhythm: what each weekday is for, plus "when the week gets too full".
---------------------------------------------------------------------------
create table if not exists public.weekly_rhythm (
  user_id uuid not null references public.profiles (id) on delete cascade,
  weekday int not null check (weekday between 0 and 6), -- 0 = Sunday
  plan text not null default '',
  primary key (user_id, weekday)
);
alter table public.weekly_rhythm enable row level security;
drop policy if exists "Read rhythm" on public.weekly_rhythm;
create policy "Read rhythm" on public.weekly_rhythm for select using (public.can_view_user(user_id));
drop policy if exists "Write my rhythm" on public.weekly_rhythm;
create policy "Write my rhythm" on public.weekly_rhythm for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.profiles add column if not exists focus_note text not null default '';
alter table public.profiles add column if not exists plan_title text not null default '';

-- The names of each quarter in a yearly plan, for example "Build the base".
alter table public.profiles add column if not exists quarter_themes text[] not null default '{}';

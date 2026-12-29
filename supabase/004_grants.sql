-- Onpace: let the app reach its tables. Run after 003. Safe to run more than once.
--
-- Supabase projects created after May 2026 no longer give the app
-- (the "authenticated" role) access to new tables automatically.
-- Row Level Security still decides which ROWS each person sees;
-- these grants only open the door to the tables at all.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on
  public.profiles,
  public.groups,
  public.group_members,
  public.goals,
  public.tasks,
  public.milestones,
  public.check_ins,
  public.cheers,
  public.notification_settings,
  public.weekly_checks,
  public.weekly_check_marks,
  public.weekly_rhythm
to authenticated, service_role;

-- Only the daily email job (service_role) uses the email log.
grant select, insert, update, delete on public.email_log to service_role;

-- The helper functions the app and the privacy rules call.
grant execute on function
  public.my_group_id(),
  public.is_group_admin(uuid),
  public.can_view_user(uuid),
  public.can_check_in(uuid),
  public.can_edit_goal(uuid),
  public.create_group(text, boolean, boolean),
  public.accept_invites()
to authenticated, service_role;

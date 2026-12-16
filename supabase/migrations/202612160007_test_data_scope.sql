-- Allow explicitly marked test fixtures to be visible only to registered test accounts.
create table internal.test_accounts (
  user_id uuid primary key references public.account_profiles(user_id) on delete cascade
);
revoke all on internal.test_accounts from public, anon, authenticated, service_role;

create function internal.test_account()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from internal.test_accounts where user_id = (select auth.uid()))
$$;
revoke all on function internal.test_account() from public, anon, authenticated;
grant execute on function internal.test_account() to authenticated;

drop policy catalog_read on public.exercise_categories;
create policy catalog_read on public.exercise_categories for select to authenticated
  using (internal.active_account() and (name not like 'TESTE · %' or internal.test_account()));

drop policy exercises_read on public.exercises;
create policy exercises_read on public.exercises for select to authenticated
  using (internal.active_account() and active and (name not like 'TESTE · %' or internal.test_account()));

drop policy equipment_categories_read on public.equipment_categories;
create policy equipment_categories_read on public.equipment_categories for select to authenticated
  using (internal.active_account() and (name not like 'TESTE · %' or internal.test_account()));

drop policy equipment_read on public.equipment;
create policy equipment_read on public.equipment for select to authenticated
  using (internal.active_account() and active and (name not like 'TESTE · %' or internal.test_account()));

drop policy equipment_exercises_read on public.equipment_exercises;
create policy equipment_exercises_read on public.equipment_exercises for select to authenticated
  using (internal.active_account() and exists (
    select 1 from public.equipment where id = equipment_id
  ));

drop policy class_activities_read on public.class_activities;
create policy class_activities_read on public.class_activities for select to authenticated
  using (internal.active_account() and active and (name not like 'TESTE · %' or internal.test_account()));

drop policy class_sessions_read on public.class_sessions;
create policy class_sessions_read on public.class_sessions for select to authenticated
  using (internal.active_account() and (location not like 'TESTE · %' or internal.test_account()));

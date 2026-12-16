create table public.training_programs (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.account_profiles(user_id),
  prescribed_by uuid not null references public.account_profiles(user_id),
  title text not null check (char_length(title) between 2 and 120),
  status text not null default 'active' check (status in ('draft', 'active', 'archived')),
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create table public.training_plans (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.training_programs(id),
  title text not null check (char_length(title) between 2 and 120),
  version integer not null default 1 check (version >= 1),
  training_days smallint[] not null default '{}',
  status text not null default 'active' check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now(),
  unique (program_id, title, version),
  check (training_days <@ array[1,2,3,4,5,6,7]::smallint[])
);
create table public.prescribed_exercises (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.training_plans(id),
  exercise_id uuid not null references public.exercises(id),
  position smallint not null check (position >= 1),
  target_sets smallint not null check (target_sets between 1 and 30),
  target_reps smallint check (target_reps between 1 and 999),
  suggested_load_kg numeric(6,2) check (suggested_load_kg between 0 and 1000),
  rest_seconds smallint check (rest_seconds between 0 and 3600),
  professional_notes text not null default '' check (char_length(professional_notes) <= 1000),
  unique (plan_id, position)
);
create table public.personal_plan_exercises (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.account_profiles(user_id),
  plan_id uuid not null references public.training_plans(id),
  exercise_id uuid not null references public.exercises(id),
  position smallint not null check (position >= 1),
  target_sets smallint not null default 1 check (target_sets between 1 and 30),
  target_reps smallint check (target_reps between 1 and 999),
  created_at timestamptz not null default now(),
  unique (member_id, plan_id, exercise_id)
);

create function internal.owns_plan(p_plan_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select internal.active_account() and exists (
    select 1 from public.training_plans p join public.training_programs g on g.id = p.program_id
    where p.id = p_plan_id and g.member_id = (select auth.uid()) and g.status = 'active' and p.status = 'active'
  );
$$;
revoke all on function internal.owns_plan(uuid) from public, anon, authenticated;
grant execute on function internal.owns_plan(uuid) to authenticated;

create table public.workout_sessions (
  id uuid primary key,
  member_id uuid not null references public.account_profiles(user_id),
  plan_id uuid references public.training_plans(id),
  source text not null check (source in ('plan', 'manual')),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'discarded')),
  snapshot_title text not null check (char_length(snapshot_title) between 1 and 120),
  started_at timestamptz not null,
  completed_at timestamptz,
  duration_seconds integer check (duration_seconds between 0 and 604800),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  unique (id, member_id),
  check ((source = 'plan' and plan_id is not null) or (source = 'manual' and plan_id is null)),
  check (completed_at is null or completed_at >= started_at),
  check ((status = 'completed') = (completed_at is not null))
);
create table public.workout_exercises (
  id uuid primary key,
  session_id uuid not null,
  member_id uuid not null,
  exercise_id uuid not null references public.exercises(id),
  snapshot_name text not null check (char_length(snapshot_name) between 1 and 120),
  position smallint not null check (position >= 1),
  added_by_member boolean not null default false,
  unique (id, session_id, member_id),
  unique (session_id, position),
  foreign key (session_id, member_id) references public.workout_sessions(id, member_id) on delete cascade
);
create table public.workout_sets (
  id uuid primary key,
  session_id uuid not null,
  member_id uuid not null,
  workout_exercise_id uuid not null,
  set_number smallint not null check (set_number between 1 and 100),
  repetitions smallint not null check (repetitions between 1 and 999),
  load_kg numeric(6,2) not null check (load_kg between 0 and 1000),
  recorded_at timestamptz not null,
  unique (workout_exercise_id, set_number),
  foreign key (workout_exercise_id, session_id, member_id) references public.workout_exercises(id, session_id, member_id) on delete cascade
);

create index training_programs_member_idx on public.training_programs(member_id, status);
create index training_programs_professional_idx on public.training_programs(prescribed_by, member_id);
create index training_plans_program_idx on public.training_plans(program_id, status);
create index prescribed_exercises_plan_idx on public.prescribed_exercises(plan_id, position);
create index personal_plan_exercises_plan_idx on public.personal_plan_exercises(member_id, plan_id, position);
create index workout_sessions_member_idx on public.workout_sessions(member_id, completed_at desc);
create index workout_sets_session_idx on public.workout_sets(session_id, workout_exercise_id, set_number);

alter table public.training_programs enable row level security;
alter table public.training_plans enable row level security;
alter table public.prescribed_exercises enable row level security;
alter table public.personal_plan_exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_sets enable row level security;

create policy programs_member_read on public.training_programs for select to authenticated
  using (member_id = (select auth.uid()) and internal.active_account() and status <> 'draft');
create policy programs_professional_read on public.training_programs for select to authenticated
  using (prescribed_by = (select auth.uid()) and internal.professional_for(member_id, 'personal_trainer'));
create policy plans_member_read on public.training_plans for select to authenticated
  using (status <> 'draft' and exists (
    select 1 from public.training_programs g where g.id = program_id and g.member_id = (select auth.uid())
  ) and internal.active_account());
create policy plans_professional_read on public.training_plans for select to authenticated
  using (exists (select 1 from public.training_programs g where g.id = program_id and g.prescribed_by = (select auth.uid())
    and internal.professional_for(g.member_id, 'personal_trainer')));
create policy prescribed_member_read on public.prescribed_exercises for select to authenticated
  using (exists (select 1 from public.training_plans p join public.training_programs g on g.id = p.program_id
    where p.id = plan_id and p.status <> 'draft' and g.member_id = (select auth.uid())) and internal.active_account());
create policy prescribed_professional_read on public.prescribed_exercises for select to authenticated
  using (exists (select 1 from public.training_plans p join public.training_programs g on g.id = p.program_id
    where p.id = plan_id and g.prescribed_by = (select auth.uid()) and internal.professional_for(g.member_id, 'personal_trainer')));
create policy personal_exercises_self_read on public.personal_plan_exercises for select to authenticated
  using (member_id = (select auth.uid()) and internal.owns_plan(plan_id));
create policy personal_exercises_self_insert on public.personal_plan_exercises for insert to authenticated
  with check (member_id = (select auth.uid()) and internal.owns_plan(plan_id));
create policy personal_exercises_self_delete on public.personal_plan_exercises for delete to authenticated
  using (member_id = (select auth.uid()) and internal.owns_plan(plan_id));
create policy workout_sessions_self_read on public.workout_sessions for select to authenticated
  using (member_id = (select auth.uid()) and internal.active_account());
create policy workout_sessions_professional_read on public.workout_sessions for select to authenticated
  using (internal.professional_for(member_id, 'personal_trainer'));
create policy workout_sessions_self_insert on public.workout_sessions for insert to authenticated
  with check (member_id = (select auth.uid()) and internal.active_account() and internal.has_role('member') and status = 'in_progress'
    and (plan_id is null or internal.owns_plan(plan_id)));
create policy workout_sessions_self_update on public.workout_sessions for update to authenticated
  using (member_id = (select auth.uid()) and internal.active_account() and status = 'in_progress')
  with check (member_id = (select auth.uid()) and internal.active_account());
create policy workout_exercises_self_read on public.workout_exercises for select to authenticated
  using (member_id = (select auth.uid()) and internal.active_account());
create policy workout_exercises_professional_read on public.workout_exercises for select to authenticated
  using (internal.professional_for(member_id, 'personal_trainer'));
create policy workout_exercises_self_insert on public.workout_exercises for insert to authenticated
  with check (member_id = (select auth.uid()) and internal.active_account());
create policy workout_exercises_self_update on public.workout_exercises for update to authenticated
  using (member_id = (select auth.uid()) and internal.active_account())
  with check (member_id = (select auth.uid()) and internal.active_account());
create policy workout_sets_self_read on public.workout_sets for select to authenticated
  using (member_id = (select auth.uid()) and internal.active_account());
create policy workout_sets_professional_read on public.workout_sets for select to authenticated
  using (internal.professional_for(member_id, 'personal_trainer'));
create policy workout_sets_self_insert on public.workout_sets for insert to authenticated
  with check (member_id = (select auth.uid()) and internal.active_account());
create policy workout_sets_self_update on public.workout_sets for update to authenticated
  using (member_id = (select auth.uid()) and internal.active_account())
  with check (member_id = (select auth.uid()) and internal.active_account());

create function internal.immutable_workout_identity()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.id <> old.id or new.member_id <> old.member_id or new.plan_id is distinct from old.plan_id
    or new.source <> old.source or new.started_at <> old.started_at or new.snapshot_title <> old.snapshot_title
  then raise exception 'workout_identity_immutable' using errcode = '22023'; end if;
  return new;
end;
$$;
create trigger workout_identity before update on public.workout_sessions
  for each row execute function internal.immutable_workout_identity();
revoke all on function internal.immutable_workout_identity() from public, anon, authenticated;

-- Historical children cannot be appended after completion.
create function internal.require_open_workout()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.workout_sessions where id = new.session_id and member_id = new.member_id and status = 'in_progress')
  then raise exception 'workout_closed' using errcode = '22023'; end if;
  return new;
end;
$$;
create trigger workout_exercises_open before insert or update on public.workout_exercises
  for each row execute function internal.require_open_workout();
create trigger workout_sets_open before insert or update on public.workout_sets
  for each row execute function internal.require_open_workout();
revoke all on function internal.require_open_workout() from public, anon, authenticated;

create function internal.immutable_workout_exercise()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.id <> old.id or new.session_id <> old.session_id or new.member_id <> old.member_id or new.exercise_id <> old.exercise_id
  then raise exception 'workout_exercise_identity_immutable' using errcode = '22023'; end if;
  return new;
end;
$$;
create trigger workout_exercise_identity before update on public.workout_exercises
  for each row execute function internal.immutable_workout_exercise();

create function internal.immutable_workout_set()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.id <> old.id or new.session_id <> old.session_id or new.member_id <> old.member_id
    or new.workout_exercise_id <> old.workout_exercise_id or new.set_number <> old.set_number
  then raise exception 'workout_set_identity_immutable' using errcode = '22023'; end if;
  return new;
end;
$$;
create trigger workout_set_identity before update on public.workout_sets
  for each row execute function internal.immutable_workout_set();
revoke all on function internal.immutable_workout_exercise(), internal.immutable_workout_set() from public, anon, authenticated;

revoke all on public.training_programs, public.training_plans, public.prescribed_exercises,
  public.personal_plan_exercises, public.workout_sessions, public.workout_exercises, public.workout_sets
  from public, anon, authenticated, service_role;
grant select on public.training_programs, public.training_plans, public.prescribed_exercises to authenticated;
grant select, insert, delete on public.personal_plan_exercises to authenticated;
grant select, insert, update on public.workout_sessions to authenticated;
grant select, insert, update on public.workout_exercises, public.workout_sets to authenticated;
grant select, insert, update, delete on public.training_programs, public.training_plans, public.prescribed_exercises,
  public.personal_plan_exercises, public.workout_sessions, public.workout_exercises, public.workout_sets to service_role;

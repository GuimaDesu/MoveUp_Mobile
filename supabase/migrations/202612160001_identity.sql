-- Apply only to an authorised test project after reviewing existing objects.
-- No client may provision accounts, grant roles, or approve itself.
create schema if not exists internal;
revoke all on schema internal from public, anon, authenticated;
grant usage on schema internal to authenticated;

create table public.account_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 50),
  member_number text unique check (member_number ~ '^[A-Za-z0-9-]{1,24}$'),
  status text not null default 'pending' check (status in ('pending', 'active', 'disabled')),
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.account_roles (
  user_id uuid not null references public.account_profiles(user_id) on delete cascade,
  role text not null check (role in ('member', 'instructor', 'personal_trainer', 'nutritionist', 'admin')),
  primary key (user_id, role)
);

create table public.coaching_assignments (
  member_id uuid not null references public.account_profiles(user_id),
  professional_id uuid not null references public.account_profiles(user_id),
  role text not null check (role in ('personal_trainer', 'nutritionist')),
  active boolean not null default true,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  primary key (member_id, professional_id, role),
  check (member_id <> professional_id),
  check (ends_at is null or ends_at > starts_at)
);

create table public.user_preferences (
  user_id uuid primary key references public.account_profiles(user_id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  notify_gym boolean not null default true,
  notify_classes boolean not null default true,
  notify_coaching boolean not null default true,
  home_sections jsonb not null default '[]'::jsonb check (jsonb_typeof(home_sections) = 'array'),
  updated_at timestamptz not null default now()
);

create table public.training_profiles (
  user_id uuid primary key references public.account_profiles(user_id) on delete cascade,
  age_years smallint check (age_years between 13 and 120),
  weight_kg numeric(5,2) check (weight_kg > 0 and weight_kg <= 500),
  height_cm numeric(5,2) check (height_cm > 0 and height_cm <= 300),
  goals text not null default '' check (char_length(goals) <= 300),
  training_days smallint[] not null default '{}',
  rest_days smallint[] not null default '{}',
  setup_complete boolean not null default false,
  updated_at timestamptz not null default now(),
  check (training_days <@ array[1,2,3,4,5,6,7]::smallint[]),
  check (rest_days <@ array[1,2,3,4,5,6,7]::smallint[]),
  check (not training_days && rest_days)
);

create function internal.active_account()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.account_profiles where user_id = (select auth.uid()) and status = 'active') $$;

create function internal.has_role(p_role text)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.account_roles where user_id = (select auth.uid()) and role = p_role) $$;

create function internal.professional_for(p_member_id uuid, p_role text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select (select auth.uid()) is not null
    and (select auth.jwt()->>'aal') = 'aal2'
    and internal.active_account()
    and exists (select 1 from public.account_profiles where user_id = p_member_id and status = 'active')
    and internal.has_role(p_role)
    and exists (
      select 1 from public.coaching_assignments
      where member_id = p_member_id and professional_id = (select auth.uid())
        and role = p_role and active and starts_at <= now()
        and (ends_at is null or ends_at > now())
    );
$$;

revoke all on function internal.active_account(), internal.has_role(text), internal.professional_for(uuid, text) from public, anon, authenticated;
grant execute on function internal.active_account(), internal.has_role(text), internal.professional_for(uuid, text) to authenticated;

alter table public.account_profiles enable row level security;
alter table public.account_roles enable row level security;
alter table public.coaching_assignments enable row level security;
alter table public.user_preferences enable row level security;
alter table public.training_profiles enable row level security;

create policy account_self_read on public.account_profiles for select to authenticated
  using (user_id = (select auth.uid()));
create policy role_self_read on public.account_roles for select to authenticated
  using (user_id = (select auth.uid()) and internal.active_account());
create policy assignment_member_read on public.coaching_assignments for select to authenticated
  using (member_id = (select auth.uid()) and internal.active_account());
create policy assignment_professional_read on public.coaching_assignments for select to authenticated
  using (professional_id = (select auth.uid()) and (select auth.jwt()->>'aal') = 'aal2' and internal.active_account());
create policy preferences_self_read on public.user_preferences for select to authenticated
  using (user_id = (select auth.uid()) and internal.active_account());
create policy preferences_self_insert on public.user_preferences for insert to authenticated
  with check (user_id = (select auth.uid()) and internal.active_account());
create policy preferences_self_update on public.user_preferences for update to authenticated
  using (user_id = (select auth.uid()) and internal.active_account())
  with check (user_id = (select auth.uid()) and internal.active_account());
create policy training_profile_self_read on public.training_profiles for select to authenticated
  using (user_id = (select auth.uid()) and internal.active_account());
create policy training_profile_professional_read on public.training_profiles for select to authenticated
  using (internal.professional_for(user_id, 'personal_trainer'));
create policy training_profile_self_insert on public.training_profiles for insert to authenticated
  with check (user_id = (select auth.uid()) and internal.active_account());
create policy training_profile_self_update on public.training_profiles for update to authenticated
  using (user_id = (select auth.uid()) and internal.active_account())
  with check (user_id = (select auth.uid()) and internal.active_account());

revoke all on public.account_profiles, public.account_roles, public.coaching_assignments, public.user_preferences, public.training_profiles from public, anon, authenticated, service_role;
grant select on public.account_profiles, public.account_roles, public.coaching_assignments to authenticated;
grant select, insert, update on public.user_preferences, public.training_profiles to authenticated;
grant select, insert, update, delete on public.account_profiles, public.account_roles,
  public.coaching_assignments, public.user_preferences, public.training_profiles to service_role;

create index coaching_assignments_professional_idx on public.coaching_assignments(professional_id, active, member_id);

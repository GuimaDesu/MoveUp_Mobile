create table public.exercise_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80)
);
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id uuid references public.exercise_categories(id),
  name text not null check (char_length(name) between 2 and 120),
  description text not null default '',
  instructions text[] not null default '{}',
  muscles text[] not null default '{}',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
create table public.equipment_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80)
);
create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.equipment_categories(id),
  identifier text not null unique check (identifier ~ '^[a-z0-9-]{1,80}$'),
  name text not null check (char_length(name) between 2 and 120),
  qr_code text not null unique check (qr_code ~ '^moveup:[a-z0-9-]{1,80}$'),
  instructions text not null default '',
  active boolean not null default true
);
create table public.equipment_exercises (
  equipment_id uuid not null references public.equipment(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  primary key (equipment_id, exercise_id)
);
create table public.exercise_media (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  storage_path text not null unique check (storage_path ~ '^[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp|gif|mp4)$'),
  media_type text not null check (media_type in ('image', 'video')),
  sort_order smallint not null default 0 check (sort_order >= 0),
  alt_text text not null default '' check (char_length(alt_text) <= 300)
);
create table public.equipment_media (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment(id) on delete cascade,
  storage_path text not null unique check (storage_path ~ '^[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp)$'),
  alt_text text not null default '' check (char_length(alt_text) <= 300)
);

create table public.class_activities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 120),
  description text not null default '',
  icon text not null default '',
  muscles text[] not null default '{}',
  active boolean not null default true
);
create table public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.class_activities(id),
  instructor_id uuid references public.account_profiles(user_id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  registration_opens_at timestamptz not null,
  registration_closes_at timestamptz not null,
  cancellation_closes_at timestamptz not null,
  capacity smallint not null check (capacity > 0 and capacity <= 500),
  confirmed_count smallint not null default 0 check (confirmed_count >= 0 and confirmed_count <= capacity),
  cancelled boolean not null default false,
  location text not null default '',
  check (ends_at > starts_at),
  check (registration_opens_at < registration_closes_at and registration_closes_at <= starts_at),
  check (cancellation_closes_at <= starts_at)
);
create table public.class_reservations (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.class_sessions(id),
  member_id uuid not null references public.account_profiles(user_id),
  status text not null check (status in ('confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (class_id, member_id)
);
create table public.class_reservation_events (
  id bigint generated always as identity primary key,
  reservation_id uuid not null references public.class_reservations(id),
  actor_id uuid not null references public.account_profiles(user_id),
  previous_status text,
  new_status text not null check (new_status in ('confirmed', 'cancelled')),
  occurred_at timestamptz not null default now()
);
create table public.class_waitlist (
  class_id uuid not null references public.class_sessions(id),
  member_id uuid not null references public.account_profiles(user_id),
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  primary key (class_id, member_id)
);

create index class_sessions_starts_idx on public.class_sessions(starts_at) where not cancelled;
create index class_reservations_confirmed_idx on public.class_reservations(class_id) where status = 'confirmed';
create index class_waitlist_created_idx on public.class_waitlist(class_id, created_at) where notified_at is null;
create index equipment_exercises_exercise_idx on public.equipment_exercises(exercise_id);
create index exercise_media_exercise_idx on public.exercise_media(exercise_id, sort_order);

alter table public.exercise_categories enable row level security;
alter table public.exercises enable row level security;
alter table public.equipment_categories enable row level security;
alter table public.equipment enable row level security;
alter table public.equipment_exercises enable row level security;
alter table public.exercise_media enable row level security;
alter table public.equipment_media enable row level security;
alter table public.class_activities enable row level security;
alter table public.class_sessions enable row level security;
alter table public.class_reservations enable row level security;
alter table public.class_reservation_events enable row level security;
alter table public.class_waitlist enable row level security;

create policy catalog_read on public.exercise_categories for select to authenticated using (internal.active_account());
create policy exercises_read on public.exercises for select to authenticated using (internal.active_account() and active);
create policy equipment_categories_read on public.equipment_categories for select to authenticated using (internal.active_account());
create policy equipment_read on public.equipment for select to authenticated using (internal.active_account() and active);
create policy equipment_exercises_read on public.equipment_exercises for select to authenticated using (internal.active_account());
create policy exercise_media_read on public.exercise_media for select to authenticated using (internal.active_account());
create policy equipment_media_read on public.equipment_media for select to authenticated using (internal.active_account());
create policy class_activities_read on public.class_activities for select to authenticated using (internal.active_account() and active);
create policy class_sessions_read on public.class_sessions for select to authenticated using (internal.active_account());
create policy reservations_member_read on public.class_reservations for select to authenticated
  using (member_id = (select auth.uid()) and internal.active_account());
create policy reservation_events_member_read on public.class_reservation_events for select to authenticated
  using (exists (select 1 from public.class_reservations r where r.id = reservation_id and r.member_id = (select auth.uid())) and internal.active_account());
create policy waitlist_member_read on public.class_waitlist for select to authenticated
  using (member_id = (select auth.uid()) and internal.active_account());

revoke all on public.exercise_categories, public.exercises, public.equipment_categories, public.equipment,
  public.equipment_exercises, public.exercise_media, public.equipment_media, public.class_activities,
  public.class_sessions, public.class_reservations, public.class_reservation_events, public.class_waitlist
  from public, anon, authenticated, service_role;
grant select on public.exercise_categories, public.exercises, public.equipment_categories, public.equipment,
  public.equipment_exercises, public.exercise_media, public.equipment_media, public.class_activities,
  public.class_sessions, public.class_reservations, public.class_reservation_events, public.class_waitlist
  to authenticated;
grant select, insert, update, delete on public.exercise_categories, public.exercises, public.equipment_categories,
  public.equipment_exercises, public.exercise_media, public.equipment_media, public.equipment,
  public.class_activities, public.class_sessions, public.class_reservations,
  public.class_reservation_events, public.class_waitlist to service_role;

-- All reservation changes go through a row-locked server-time transaction.
create function public.book_class(p_class_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_member uuid := (select auth.uid()); v_class public.class_sessions%rowtype; v_id uuid; v_previous text;
begin
  if v_member is null or not internal.active_account() or not internal.has_role('member') then raise exception 'not_authorized' using errcode = '42501'; end if;
  select * into v_class from public.class_sessions where id = p_class_id for update;
  if not found then raise exception 'class_not_found' using errcode = 'P0002'; end if;
  if v_class.cancelled then raise exception 'class_cancelled' using errcode = '22023'; end if;
  select id, status into v_id, v_previous from public.class_reservations where class_id = p_class_id and member_id = v_member;
  if v_previous = 'confirmed' then return v_id; end if;
  if now() < v_class.registration_opens_at or now() >= v_class.registration_closes_at or now() >= v_class.starts_at then
    raise exception 'registration_closed' using errcode = '22023';
  end if;
  if v_class.confirmed_count >= v_class.capacity then raise exception 'class_full' using errcode = '22023'; end if;
  insert into public.class_reservations(class_id, member_id, status) values (p_class_id, v_member, 'confirmed')
    on conflict (class_id, member_id) do update set status = 'confirmed', updated_at = now() returning id into v_id;
  update public.class_sessions set confirmed_count = confirmed_count + 1 where id = p_class_id;
  insert into public.class_reservation_events(reservation_id, actor_id, previous_status, new_status)
    values (v_id, v_member, v_previous, 'confirmed');
  delete from public.class_waitlist where class_id = p_class_id and member_id = v_member;
  return v_id;
end;
$$;

create function public.cancel_class(p_class_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_member uuid := (select auth.uid()); v_class public.class_sessions%rowtype; v_id uuid; v_status text;
begin
  if v_member is null or not internal.active_account() or not internal.has_role('member') then raise exception 'not_authorized' using errcode = '42501'; end if;
  select * into v_class from public.class_sessions where id = p_class_id for update;
  if not found then raise exception 'class_not_found' using errcode = 'P0002'; end if;
  select id, status into v_id, v_status from public.class_reservations where class_id = p_class_id and member_id = v_member;
  if v_status is null or v_status = 'cancelled' then return false; end if;
  if not v_class.cancelled and (now() >= v_class.cancellation_closes_at or now() >= v_class.starts_at) then
    raise exception 'cancellation_closed' using errcode = '22023';
  end if;
  update public.class_reservations set status = 'cancelled', updated_at = now() where id = v_id;
  update public.class_sessions set confirmed_count = confirmed_count - 1 where id = p_class_id;
  insert into public.class_reservation_events(reservation_id, actor_id, previous_status, new_status)
    values (v_id, v_member, 'confirmed', 'cancelled');
  return true;
end;
$$;

create function public.watch_class(p_class_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_member uuid := (select auth.uid()); v_class public.class_sessions%rowtype;
begin
  if v_member is null or not internal.active_account() or not internal.has_role('member') then raise exception 'not_authorized' using errcode = '42501'; end if;
  select * into v_class from public.class_sessions where id = p_class_id for update;
  if not found or v_class.cancelled or v_class.starts_at <= now() or v_class.registration_closes_at <= now() then
    raise exception 'class_unavailable' using errcode = '22023';
  end if;
  if v_class.confirmed_count < v_class.capacity then raise exception 'places_available' using errcode = '22023'; end if;
  if exists (select 1 from public.class_reservations where class_id = p_class_id and member_id = v_member and status = 'confirmed') then return false; end if;
  insert into public.class_waitlist(class_id, member_id) values (p_class_id, v_member) on conflict do nothing;
  return true;
end;
$$;

create function public.unwatch_class(p_class_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_member uuid := (select auth.uid());
begin
  if v_member is null or not internal.active_account() then raise exception 'not_authorized' using errcode = '42501'; end if;
  delete from public.class_waitlist where class_id = p_class_id and member_id = v_member;
  return found;
end;
$$;

revoke all on function public.book_class(uuid), public.cancel_class(uuid), public.watch_class(uuid), public.unwatch_class(uuid) from public, anon, authenticated;
grant execute on function public.book_class(uuid), public.cancel_class(uuid), public.watch_class(uuid), public.unwatch_class(uuid) to authenticated;

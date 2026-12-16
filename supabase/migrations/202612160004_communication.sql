create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.account_profiles(user_id),
  professional_id uuid not null references public.account_profiles(user_id),
  role text not null check (role in ('personal_trainer', 'nutritionist')),
  created_at timestamptz not null default now(),
  unique (member_id, professional_id, role),
  check (member_id <> professional_id)
);

create function internal.conversation_access(p_conversation_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select internal.active_account() and exists (
    select 1 from public.conversations c where c.id = p_conversation_id and
      (c.member_id = (select auth.uid()) or
       (c.professional_id = (select auth.uid()) and internal.professional_for(c.member_id, c.role)))
  );
$$;
revoke all on function internal.conversation_access(uuid) from public, anon, authenticated;
grant execute on function internal.conversation_access(uuid) to authenticated;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id),
  sender_id uuid not null default auth.uid() references public.account_profiles(user_id),
  body text not null default '' check (char_length(body) <= 4000),
  attachment_path text check (attachment_path ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$'),
  sent_at timestamptz not null default now(),
  check (char_length(body) > 0 or attachment_path is not null)
);
create table public.message_reads (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.account_profiles(user_id),
  read_at timestamptz not null default now(),
  primary key (message_id, user_id)
);
create table public.nutrition_notes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.account_profiles(user_id),
  professional_id uuid not null default auth.uid() references public.account_profiles(user_id),
  body text not null check (char_length(body) between 1 and 4000),
  visible_to_member boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 4000),
  audience text not null check (audience in ('all', 'members', 'professionals', 'individual')),
  image_path text,
  published_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at is null or expires_at > published_at)
);
create table public.announcement_recipients (
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  user_id uuid not null references public.account_profiles(user_id),
  primary key (announcement_id, user_id)
);
create table public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.account_profiles(user_id),
  source_key text not null check (char_length(source_key) between 1 and 200),
  category text not null check (category in ('gym', 'classes', 'coaching')),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 1000),
  target_kind text check (target_kind in ('class', 'message', 'announcement', 'workout')),
  target_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  hidden_at timestamptz,
  unique (user_id, source_key)
);

create table public.attendance_visits (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.account_profiles(user_id),
  entered_at timestamptz not null,
  exited_at timestamptz,
  source text not null check (source in ('access_control', 'staff_verified')),
  verified_by uuid references public.account_profiles(user_id),
  check (exited_at is null or exited_at >= entered_at)
);
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.account_profiles(user_id),
  professional_id uuid not null references public.account_profiles(user_id),
  kind text not null check (kind in ('training', 'nutrition', 'assessment')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null check (status in ('scheduled', 'completed', 'cancelled', 'missed')),
  check (ends_at > starts_at)
);
create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null references public.account_profiles(user_id),
  action text not null check (char_length(action) between 2 and 100),
  entity_name text not null check (char_length(entity_name) between 2 and 100),
  entity_id uuid,
  correlation_id uuid not null,
  occurred_at timestamptz not null default now()
);

create index conversations_professional_idx on public.conversations(professional_id, member_id);
create index messages_conversation_idx on public.messages(conversation_id, sent_at desc, id);
create index nutrition_notes_member_idx on public.nutrition_notes(member_id, created_at desc);
create index announcements_published_idx on public.announcements(published_at desc);
create index notification_deliveries_user_idx on public.notification_deliveries(user_id, created_at desc) where hidden_at is null;
create index attendance_visits_member_idx on public.attendance_visits(member_id, entered_at desc);
create index appointments_member_idx on public.appointments(member_id, starts_at desc);
create index admin_audit_log_occurred_idx on public.admin_audit_log(occurred_at desc);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.message_reads enable row level security;
alter table public.nutrition_notes enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_recipients enable row level security;
alter table public.notification_deliveries enable row level security;
alter table public.attendance_visits enable row level security;
alter table public.appointments enable row level security;
alter table public.admin_audit_log enable row level security;

create policy conversations_participant_read on public.conversations for select to authenticated
  using (internal.conversation_access(id));
create policy messages_participant_read on public.messages for select to authenticated
  using (internal.conversation_access(conversation_id));
create policy messages_participant_insert on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and internal.conversation_access(conversation_id));
create policy message_reads_self_read on public.message_reads for select to authenticated
  using (user_id = (select auth.uid()) and internal.active_account());
create policy message_reads_self_insert on public.message_reads for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.messages m where m.id = message_id and internal.conversation_access(m.conversation_id)
  ));
create policy nutrition_member_read on public.nutrition_notes for select to authenticated
  using (member_id = (select auth.uid()) and visible_to_member and internal.active_account());
create policy nutrition_professional_read on public.nutrition_notes for select to authenticated
  using (professional_id = (select auth.uid()) and internal.professional_for(member_id, 'nutritionist'));
create policy nutrition_professional_insert on public.nutrition_notes for insert to authenticated
  with check (professional_id = (select auth.uid()) and internal.professional_for(member_id, 'nutritionist'));
create policy announcements_audience_read on public.announcements for select to authenticated
  using (internal.active_account() and published_at <= now() and (expires_at is null or expires_at > now())
    and (audience = 'all' or
      (audience = 'members' and internal.has_role('member')) or
      (audience = 'professionals' and (select auth.jwt()->>'aal') = 'aal2' and
        (internal.has_role('instructor') or internal.has_role('personal_trainer') or internal.has_role('nutritionist') or internal.has_role('admin'))) or
      (audience = 'individual' and exists (
        select 1 from public.announcement_recipients r where r.announcement_id = id and r.user_id = (select auth.uid())
      ))));
create policy announcement_recipients_self_read on public.announcement_recipients for select to authenticated
  using (user_id = (select auth.uid()) and internal.active_account());
create policy notification_self_read on public.notification_deliveries for select to authenticated
  using (user_id = (select auth.uid()) and internal.active_account());
create policy notification_self_update on public.notification_deliveries for update to authenticated
  using (user_id = (select auth.uid()) and internal.active_account())
  with check (user_id = (select auth.uid()) and internal.active_account());
create policy attendance_member_read on public.attendance_visits for select to authenticated
  using (member_id = (select auth.uid()) and internal.active_account());
create policy appointments_member_read on public.appointments for select to authenticated
  using (member_id = (select auth.uid()) and internal.active_account());
create policy appointments_professional_read on public.appointments for select to authenticated
  using (professional_id = (select auth.uid()) and (select auth.jwt()->>'aal') = 'aal2' and internal.active_account());

revoke all on public.conversations, public.messages, public.message_reads, public.nutrition_notes,
  public.announcements, public.announcement_recipients, public.notification_deliveries,
  public.attendance_visits, public.appointments, public.admin_audit_log from public, anon, authenticated, service_role;
grant select on public.conversations, public.announcements, public.announcement_recipients,
  public.attendance_visits, public.appointments to authenticated;
grant select, insert(id, conversation_id, body) on public.messages to authenticated;
grant select, insert(message_id, user_id) on public.message_reads to authenticated;
grant select, insert(member_id, body, visible_to_member) on public.nutrition_notes to authenticated;
grant select, update(read_at, hidden_at) on public.notification_deliveries to authenticated;
grant select, insert, update, delete on public.conversations, public.messages, public.message_reads,
  public.nutrition_notes, public.announcements, public.announcement_recipients,
  public.notification_deliveries, public.attendance_visits, public.appointments to service_role;
grant select, insert on public.admin_audit_log to service_role;

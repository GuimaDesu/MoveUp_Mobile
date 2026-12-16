-- Seed idempotente para a conta de teste. Define moveup.test_member_id na sessao
-- antes de executar. A migration 202612160007 limita as linhas TESTE a esta conta.

do $$
declare
  v_member_id uuid := nullif(current_setting('moveup.test_member_id', true), '')::uuid;
  v_member_status text;
  v_category_chest uuid;
  v_category_legs uuid;
  v_category_back uuid;
  v_category_core uuid;
  v_equipment_category uuid;
  v_spinning uuid := '42000000-0000-4000-8000-000000000011';
  v_mobility uuid := '42000000-0000-4000-8000-000000000012';
  v_circuit uuid := '42000000-0000-4000-8000-000000000013';
  v_class_start timestamptz;
  v_reservation uuid := '43000000-0000-4000-8000-000000000001';
begin
  if v_member_id is null then
    raise exception 'Define moveup.test_member_id com o UUID da conta de teste antes de executar o seed.';
  end if;

  select status into v_member_status from public.account_profiles where user_id = v_member_id;
  if v_member_status is distinct from 'active'
    or not exists (select 1 from public.account_roles where user_id = v_member_id and role = 'member') then
    raise exception 'A conta indicada tem de estar ativa e ter a funcao member.';
  end if;

  insert into internal.test_accounts(user_id) values (v_member_id) on conflict do nothing;

  insert into public.exercise_categories(name) values
    ('TESTE · Peito'), ('TESTE · Pernas'), ('TESTE · Costas'), ('TESTE · Core')
    on conflict (name) do nothing;
  select id into v_category_chest from public.exercise_categories where name = 'TESTE · Peito';
  select id into v_category_legs from public.exercise_categories where name = 'TESTE · Pernas';
  select id into v_category_back from public.exercise_categories where name = 'TESTE · Costas';
  select id into v_category_core from public.exercise_categories where name = 'TESTE · Core';

  insert into public.exercises(id, slug, category_id, name, description, instructions, muscles, active) values
    ('41000000-0000-4000-8000-000000000001', 'teste-supino-reto', v_category_chest, 'TESTE · Supino reto', 'Exercício fictício para testar o catálogo e o registo de séries.', array['Deita-te no banco e apoia os pés no chão.', 'Desce a barra com controlo.', 'Empurra a barra para cima sem bloquear os cotovelos.'], array['Peitoral', 'Tríceps'], true),
    ('41000000-0000-4000-8000-000000000002', 'teste-press-ombros', v_category_chest, 'TESTE · Press de ombros', 'Exercício fictício de empurrar para testar planos.', array['Ajusta o banco e mantém as costas apoiadas.', 'Empurra as pegas para cima com controlo.', 'Regressa lentamente à posição inicial.'], array['Ombros', 'Tríceps'], true),
    ('41000000-0000-4000-8000-000000000003', 'teste-leg-press', v_category_legs, 'TESTE · Leg press', 'Exercício fictício para testar o plano de pernas.', array['Apoia os pés na plataforma.', 'Empurra sem bloquear os joelhos.', 'Desce a plataforma lentamente.'], array['Quadríceps', 'Glúteos'], true),
    ('41000000-0000-4000-8000-000000000004', 'teste-remada-sentada', v_category_back, 'TESTE · Remada sentada', 'Exercício fictício para testar costas e histórico.', array['Senta-te com o tronco estável.', 'Puxa as pegas em direção ao tronco.', 'Estende os braços lentamente.'], array['Costas', 'Bíceps'], true),
    ('41000000-0000-4000-8000-000000000005', 'teste-prancha', v_category_core, 'TESTE · Prancha', 'Exercício fictício para testar o catálogo e os planos.', array['Apoia os antebraços e os pés.', 'Mantém o corpo alinhado.', 'Respira de forma contínua durante o exercício.'], array['Abdominais', 'Core'], true)
  on conflict (id) do update set slug = excluded.slug, category_id = excluded.category_id, name = excluded.name,
    description = excluded.description, instructions = excluded.instructions, muscles = excluded.muscles, active = true;

  insert into public.equipment_categories(name) values ('TESTE · Equipamento') on conflict (name) do nothing;
  select id into v_equipment_category from public.equipment_categories where name = 'TESTE · Equipamento';
  insert into public.equipment(id, category_id, identifier, name, qr_code, instructions, active) values
    ('41100000-0000-4000-8000-000000000001', v_equipment_category, 'teste-banco-reto', 'TESTE · Banco reto', 'moveup:teste-banco-reto', 'Equipamento fictício para validar a leitura de QR.', true),
    ('41100000-0000-4000-8000-000000000002', v_equipment_category, 'teste-leg-press', 'TESTE · Leg press', 'moveup:teste-leg-press', 'Equipamento fictício para validar a leitura de QR.', true),
    ('41100000-0000-4000-8000-000000000003', v_equipment_category, 'teste-remada', 'TESTE · Remada', 'moveup:teste-remada', 'Equipamento fictício para validar a leitura de QR.', true)
  on conflict (id) do update set category_id = excluded.category_id, identifier = excluded.identifier,
    name = excluded.name, qr_code = excluded.qr_code, instructions = excluded.instructions, active = true;
  insert into public.equipment_exercises(equipment_id, exercise_id) values
    ('41100000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001'),
    ('41100000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000003'),
    ('41100000-0000-4000-8000-000000000003', '41000000-0000-4000-8000-000000000004')
    on conflict do nothing;

  insert into public.class_activities(id, name, description, icon, muscles, active) values
    (v_spinning, 'TESTE · Spinning', 'Aula fictícia para testar horários, vagas e reservas.', '🚴', array['Pernas', 'Glúteos'], true),
    (v_mobility, 'TESTE · Mobilidade', 'Aula fictícia de mobilidade e alongamentos.', '🧘', array['Core', 'Costas'], true),
    (v_circuit, 'TESTE · Circuito funcional', 'Aula fictícia para testar o calendário de aulas.', '🏋️', array['Pernas', 'Core', 'Ombros'], true)
  on conflict (id) do update set name = excluded.name, description = excluded.description,
    icon = excluded.icon, muscles = excluded.muscles, active = true;

  insert into public.training_profiles(user_id, age_years, weight_kg, height_cm, goals, training_days, rest_days, setup_complete)
  values (v_member_id, 25, 72.5, 176, 'TESTE · Melhorar a força geral e a consistência.', array[1,3,5]::smallint[], array[2,4,6,7]::smallint[], true)
  on conflict (user_id) do update set age_years = excluded.age_years, weight_kg = excluded.weight_kg,
    height_cm = excluded.height_cm, goals = excluded.goals, training_days = excluded.training_days,
    rest_days = excluded.rest_days, setup_complete = true
  where public.training_profiles.goals like 'TESTE · %'
    or encode(convert_to(public.training_profiles.goals, 'UTF8'), 'hex') like '544553544520c382c2b7%';

  insert into public.training_programs(id, member_id, prescribed_by, title, status, starts_on, ends_on)
  values ('41200000-0000-4000-8000-000000000001', v_member_id, v_member_id, 'TESTE · Programa de treino', 'active', current_date - 14, current_date + 30)
  on conflict (id) do update set member_id = excluded.member_id, prescribed_by = excluded.prescribed_by,
    title = excluded.title, status = 'active', starts_on = excluded.starts_on, ends_on = excluded.ends_on;
  insert into public.training_plans(id, program_id, title, version, training_days, status) values
    ('41200000-0000-4000-8000-000000000011', '41200000-0000-4000-8000-000000000001', 'TESTE · Plano A · Peito e ombros', 1, array[1,5]::smallint[], 'active'),
    ('41200000-0000-4000-8000-000000000012', '41200000-0000-4000-8000-000000000001', 'TESTE · Plano B · Costas e core', 1, array[3]::smallint[], 'active'),
    ('41200000-0000-4000-8000-000000000013', '41200000-0000-4000-8000-000000000001', 'TESTE · Plano C · Pernas', 1, array[5]::smallint[], 'active')
  on conflict (id) do update set program_id = excluded.program_id, title = excluded.title,
    training_days = excluded.training_days, status = 'active';
  insert into public.prescribed_exercises(id, plan_id, exercise_id, position, target_sets, target_reps, suggested_load_kg, rest_seconds, professional_notes) values
    ('41300000-0000-4000-8000-000000000011', '41200000-0000-4000-8000-000000000011', '41000000-0000-4000-8000-000000000001', 1, 3, 10, 30, 90, 'TESTE · Carga fictícia. Ajusta apenas para validar o registo.'),
    ('41300000-0000-4000-8000-000000000012', '41200000-0000-4000-8000-000000000011', '41000000-0000-4000-8000-000000000002', 2, 3, 10, 15, 75, 'TESTE · Dados fictícios.'),
    ('41300000-0000-4000-8000-000000000013', '41200000-0000-4000-8000-000000000011', '41000000-0000-4000-8000-000000000005', 3, 3, 30, null, 60, 'TESTE · Dados fictícios.'),
    ('41300000-0000-4000-8000-000000000021', '41200000-0000-4000-8000-000000000012', '41000000-0000-4000-8000-000000000004', 1, 3, 12, 25, 90, 'TESTE · Carga fictícia.'),
    ('41300000-0000-4000-8000-000000000022', '41200000-0000-4000-8000-000000000012', '41000000-0000-4000-8000-000000000005', 2, 3, 30, null, 60, 'TESTE · Dados fictícios.'),
    ('41300000-0000-4000-8000-000000000031', '41200000-0000-4000-8000-000000000013', '41000000-0000-4000-8000-000000000003', 1, 4, 10, 50, 90, 'TESTE · Carga fictícia.'),
    ('41300000-0000-4000-8000-000000000032', '41200000-0000-4000-8000-000000000013', '41000000-0000-4000-8000-000000000005', 2, 3, 30, null, 60, 'TESTE · Dados fictícios.')
  on conflict (id) do update set plan_id = excluded.plan_id, exercise_id = excluded.exercise_id,
    position = excluded.position, target_sets = excluded.target_sets, target_reps = excluded.target_reps,
    suggested_load_kg = excluded.suggested_load_kg, rest_seconds = excluded.rest_seconds,
    professional_notes = excluded.professional_notes;

  v_class_start := ((date_trunc('day', now() at time zone 'Europe/Lisbon') + interval '2 days' + time '18:30') at time zone 'Europe/Lisbon');
  insert into public.class_sessions(id, activity_id, starts_at, ends_at, registration_opens_at, registration_closes_at, cancellation_closes_at, capacity, confirmed_count, location)
  values
    ('42000000-0000-4000-8000-000000000001', v_spinning, v_class_start, v_class_start + interval '45 minutes', now() - interval '1 hour', v_class_start, v_class_start - interval '15 minutes', 20, 1, 'TESTE · Sala de aulas'),
    ('42000000-0000-4000-8000-000000000002', v_mobility, v_class_start + interval '1 day', v_class_start + interval '1 day 50 minutes', now() - interval '1 hour', v_class_start + interval '1 day', v_class_start + interval '1 day - 15 minutes', 16, 0, 'TESTE · Sala de aulas'),
    ('42000000-0000-4000-8000-000000000003', v_circuit, v_class_start + interval '3 days', v_class_start + interval '3 days 45 minutes', now() - interval '1 hour', v_class_start + interval '3 days', v_class_start + interval '3 days - 15 minutes', 18, 0, 'TESTE · Sala de aulas')
  on conflict (id) do update set activity_id = excluded.activity_id, starts_at = excluded.starts_at,
    ends_at = excluded.ends_at, registration_opens_at = excluded.registration_opens_at,
    registration_closes_at = excluded.registration_closes_at, cancellation_closes_at = excluded.cancellation_closes_at,
    capacity = excluded.capacity, confirmed_count = excluded.confirmed_count, cancelled = false, location = excluded.location;
  insert into public.class_reservations(id, class_id, member_id, status)
  values (v_reservation, '42000000-0000-4000-8000-000000000001', v_member_id, 'confirmed')
  on conflict (id) do update set class_id = excluded.class_id, member_id = excluded.member_id, status = 'confirmed', updated_at = now();
  insert into public.class_reservation_events(reservation_id, actor_id, previous_status, new_status)
  select v_reservation, v_member_id, null, 'confirmed'
  where not exists (select 1 from public.class_reservation_events where reservation_id = v_reservation and new_status = 'confirmed');

  insert into public.workout_sessions(id, member_id, plan_id, source, status, snapshot_title, started_at, notes)
  values
    ('41400000-0000-4000-8000-000000000001', v_member_id, '41200000-0000-4000-8000-000000000011', 'plan', 'in_progress', 'TESTE · Treino A · Peito e ombros', now() - interval '3 days 1 hour', 'TESTE · Sessão fictícia para validar o histórico.'),
    ('41400000-0000-4000-8000-000000000002', v_member_id, '41200000-0000-4000-8000-000000000012', 'plan', 'in_progress', 'TESTE · Treino B · Costas e core', now() - interval '1 day 1 hour', 'TESTE · Sessão fictícia para validar a evolução.')
  on conflict (id) do update set status = 'in_progress', completed_at = null, duration_seconds = null, notes = excluded.notes;
  insert into public.workout_exercises(id, session_id, member_id, exercise_id, snapshot_name, position) values
    ('41500000-0000-4000-8000-000000000011', '41400000-0000-4000-8000-000000000001', v_member_id, '41000000-0000-4000-8000-000000000001', 'TESTE · Supino reto', 1),
    ('41500000-0000-4000-8000-000000000012', '41400000-0000-4000-8000-000000000001', v_member_id, '41000000-0000-4000-8000-000000000002', 'TESTE · Press de ombros', 2),
    ('41500000-0000-4000-8000-000000000021', '41400000-0000-4000-8000-000000000002', v_member_id, '41000000-0000-4000-8000-000000000004', 'TESTE · Remada sentada', 1),
    ('41500000-0000-4000-8000-000000000022', '41400000-0000-4000-8000-000000000002', v_member_id, '41000000-0000-4000-8000-000000000005', 'TESTE · Prancha', 2)
  on conflict (id) do update set session_id = excluded.session_id, member_id = excluded.member_id,
    exercise_id = excluded.exercise_id, snapshot_name = excluded.snapshot_name, position = excluded.position;
  insert into public.workout_sets(id, session_id, member_id, workout_exercise_id, set_number, repetitions, load_kg, recorded_at) values
    ('41600000-0000-4000-8000-000000000011', '41400000-0000-4000-8000-000000000001', v_member_id, '41500000-0000-4000-8000-000000000011', 1, 10, 25, now() - interval '3 days 50 minutes'),
    ('41600000-0000-4000-8000-000000000012', '41400000-0000-4000-8000-000000000001', v_member_id, '41500000-0000-4000-8000-000000000011', 2, 10, 27.5, now() - interval '3 days 45 minutes'),
    ('41600000-0000-4000-8000-000000000013', '41400000-0000-4000-8000-000000000001', v_member_id, '41500000-0000-4000-8000-000000000011', 3, 8, 30, now() - interval '3 days 40 minutes'),
    ('41600000-0000-4000-8000-000000000014', '41400000-0000-4000-8000-000000000001', v_member_id, '41500000-0000-4000-8000-000000000012', 1, 10, 12.5, now() - interval '3 days 35 minutes'),
    ('41600000-0000-4000-8000-000000000015', '41400000-0000-4000-8000-000000000001', v_member_id, '41500000-0000-4000-8000-000000000012', 2, 10, 12.5, now() - interval '3 days 30 minutes'),
    ('41600000-0000-4000-8000-000000000016', '41400000-0000-4000-8000-000000000001', v_member_id, '41500000-0000-4000-8000-000000000012', 3, 9, 15, now() - interval '3 days 25 minutes'),
    ('41600000-0000-4000-8000-000000000021', '41400000-0000-4000-8000-000000000002', v_member_id, '41500000-0000-4000-8000-000000000021', 1, 12, 22.5, now() - interval '1 day 50 minutes'),
    ('41600000-0000-4000-8000-000000000022', '41400000-0000-4000-8000-000000000002', v_member_id, '41500000-0000-4000-8000-000000000021', 2, 12, 25, now() - interval '1 day 45 minutes'),
    ('41600000-0000-4000-8000-000000000023', '41400000-0000-4000-8000-000000000002', v_member_id, '41500000-0000-4000-8000-000000000021', 3, 10, 27.5, now() - interval '1 day 40 minutes'),
    ('41600000-0000-4000-8000-000000000024', '41400000-0000-4000-8000-000000000002', v_member_id, '41500000-0000-4000-8000-000000000022', 1, 30, 0, now() - interval '1 day 35 minutes'),
    ('41600000-0000-4000-8000-000000000025', '41400000-0000-4000-8000-000000000002', v_member_id, '41500000-0000-4000-8000-000000000022', 2, 30, 0, now() - interval '1 day 30 minutes'),
    ('41600000-0000-4000-8000-000000000026', '41400000-0000-4000-8000-000000000002', v_member_id, '41500000-0000-4000-8000-000000000022', 3, 30, 0, now() - interval '1 day 25 minutes')
  on conflict (id) do update set session_id = excluded.session_id, member_id = excluded.member_id,
    workout_exercise_id = excluded.workout_exercise_id, set_number = excluded.set_number,
    repetitions = excluded.repetitions, load_kg = excluded.load_kg, recorded_at = excluded.recorded_at;

  update public.workout_sessions set status = 'completed', completed_at = started_at + interval '1 hour', duration_seconds = 3600
  where id in ('41400000-0000-4000-8000-000000000001', '41400000-0000-4000-8000-000000000002')
    and member_id = v_member_id;

  insert into public.attendance_visits(id, member_id, entered_at, exited_at, source, verified_by) values
    ('41700000-0000-4000-8000-000000000001', v_member_id, now() - interval '6 days 2 hours', now() - interval '6 days 1 hour', 'staff_verified', v_member_id),
    ('41700000-0000-4000-8000-000000000002', v_member_id, now() - interval '4 days 2 hours', now() - interval '4 days 1 hour', 'staff_verified', v_member_id),
    ('41700000-0000-4000-8000-000000000003', v_member_id, now() - interval '3 days 2 hours', now() - interval '3 days 1 hour', 'staff_verified', v_member_id),
    ('41700000-0000-4000-8000-000000000004', v_member_id, now() - interval '1 day 2 hours', now() - interval '1 day 1 hour', 'staff_verified', v_member_id)
  on conflict (id) do update set member_id = excluded.member_id, entered_at = excluded.entered_at,
    exited_at = excluded.exited_at, source = excluded.source, verified_by = excluded.verified_by;

  insert into public.nutrition_notes(id, member_id, professional_id, body, visible_to_member)
  values ('41800000-0000-4000-8000-000000000001', v_member_id, v_member_id,
    'TESTE · Nota fictícia para confirmar o separador de nutrição e o peso de exemplo.', true)
  on conflict (id) do update set member_id = excluded.member_id, professional_id = excluded.professional_id,
    body = excluded.body, visible_to_member = true;

  insert into public.announcements(id, title, body, audience, published_at, expires_at)
  values ('41900000-0000-4000-8000-000000000001', 'TESTE · Dados fictícios ativos',
    'Este comunicado é apenas uma amostra para testar a conta. Não representa horários, treinos ou serviços reais do ginásio.',
    'individual', now(), now() + interval '90 days')
  on conflict (id) do update set title = excluded.title, body = excluded.body,
    audience = 'individual', published_at = excluded.published_at, expires_at = excluded.expires_at;
  insert into public.announcement_recipients(announcement_id, user_id)
  values ('41900000-0000-4000-8000-000000000001', v_member_id)
  on conflict do nothing;
end;
$$;

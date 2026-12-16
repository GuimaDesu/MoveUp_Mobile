import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';

const migrationPaths = [
  '202612160001_identity.sql',
  '202612160002_catalog_classes.sql',
  '202612160003_training.sql',
  '202612160004_communication.sql',
  '202612160005_storage.sql',
  '202612160006_first_login.sql',
  '202612160007_test_data_scope.sql',
];

async function createDatabase() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    grant usage on schema auth to authenticated;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create function auth.jwt() returns jsonb language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
    $$;
    create schema storage;
    grant usage on schema storage to authenticated;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant select on storage.objects to authenticated;
  `);
  for (const migration of migrationPaths) {
    const sql = await readFile(path.join('supabase', 'migrations', migration), 'utf8');
    await db.exec(sql);
  }
  return db;
}

const memberA = '11111111-1111-4111-8111-111111111111';
const memberB = '22222222-2222-4222-8222-222222222222';
const trainerA = '33333333-3333-4333-8333-333333333333';
const trainerB = '44444444-4444-4444-8444-444444444444';
const admin = '55555555-5555-4555-8555-555555555555';
const classId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const activityId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const conversationId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

async function seedAccounts(db) {
  for (const [id, role] of [[memberA, 'member'], [memberB, 'member'], [trainerA, 'personal_trainer'], [trainerB, 'personal_trainer'], [admin, 'admin']]) {
    await db.query('insert into auth.users(id, email) values ($1, $2)', [id, `${id.slice(0, 8)}@example.test`]);
    await db.query('insert into public.account_profiles(user_id, display_name, status) values ($1, $2, $3)', [id, 'Conta fictícia', 'active']);
    await db.query('insert into public.account_roles(user_id, role) values ($1, $2)', [id, role]);
  }
  await db.query('insert into public.coaching_assignments(member_id, professional_id, role) values ($1, $2, $3)', [memberA, trainerA, 'personal_trainer']);
  await db.query('insert into public.conversations(id, member_id, professional_id, role) values ($1, $2, $3, $4)', [conversationId, memberA, trainerA, 'personal_trainer']);
  await db.query('insert into public.class_activities(id, name) values ($1, $2)', [activityId, 'Aula fictícia']);
  await db.query(`insert into public.class_sessions(id, activity_id, starts_at, ends_at, registration_opens_at,
    registration_closes_at, cancellation_closes_at, capacity) values ($1, $2, now() + interval '1 day',
    now() + interval '25 hours', now() - interval '1 day', now() + interval '2 hours',
    now() + interval '3 hours', 1)`, [classId, activityId]);
}

async function asUser(db, userId, aal, action) {
  await db.query('select set_config($1, $2, false)', ['request.jwt.claim.sub', userId]);
  await db.query('select set_config($1, $2, false)', ['request.jwt.claims', JSON.stringify({ sub: userId, aal })]);
  await db.exec('set role authenticated');
  try {
    return await action();
  } finally {
    await db.exec('reset role');
  }
}

test('all migrations apply and every public table has RLS', async () => {
  const db = await createDatabase();
  try {
    const { rows } = await db.query(`
      select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
    `);
    assert.equal(rows.length, 34);
    assert.ok(rows.every((row) => row.relrowsecurity), rows.filter((row) => !row.relrowsecurity).map((row) => row.relname).join(', '));
    const { rows: privileges } = await db.query(`select
      has_table_privilege('anon', 'public.account_profiles', 'SELECT') as anon_profile,
      has_table_privilege('authenticated', 'public.account_roles', 'INSERT') as user_role_write,
      has_table_privilege('authenticated', 'public.admin_audit_log', 'SELECT') as user_audit_read,
      has_table_privilege('service_role', 'public.admin_audit_log', 'INSERT') as backend_audit_write,
      has_table_privilege('service_role', 'public.admin_audit_log', 'UPDATE') as backend_audit_edit,
      has_function_privilege('anon', 'public.book_class(uuid)', 'EXECUTE') as anon_booking,
      has_function_privilege('authenticated', 'public.book_class(uuid)', 'EXECUTE') as member_booking`);
    assert.deepEqual(privileges[0], { anon_profile: false, user_role_write: false, user_audit_read: false,
      backend_audit_write: true, backend_audit_edit: false, anon_booking: false, member_booking: true });
  } finally {
    await db.close();
  }
});

test('first-login tutorial completion persists only in the member account', async () => {
  const db = await createDatabase();
  try {
    await seedAccounts(db);
    await asUser(db, memberA, 'aal1', async () => {
      await db.query('insert into public.user_preferences(user_id, onboarding_completed_at) values ($1, now())', [memberA]);
      const { rows } = await db.query('select user_id, onboarding_completed_at is not null as completed from public.user_preferences');
      assert.deepEqual(rows, [{ user_id: memberA, completed: true }]);
    });
    await asUser(db, memberB, 'aal1', async () => {
      const { rows } = await db.query('select user_id from public.user_preferences');
      assert.deepEqual(rows, []);
      await assert.rejects(db.query('insert into public.user_preferences(user_id, onboarding_completed_at) values ($1, now())', [memberA]));
    });
  } finally { await db.close(); }
});

test('TESTE catalog and class fixtures are visible only to registered test accounts', async () => {
  const db = await createDatabase();
  try {
    await seedAccounts(db);
    await db.query('insert into internal.test_accounts(user_id) values ($1)', [memberA]);
    const category = await db.query("insert into public.exercise_categories(name) values ('TESTE · Core') returning id");
    const equipmentCategory = await db.query("insert into public.equipment_categories(name) values ('TESTE · Equipamento') returning id");
    await db.query(`insert into public.exercises(slug, category_id, name) values ('teste-prancha', $1, 'TESTE · Prancha')`, [category.rows[0].id]);
    const equipment = await db.query(`insert into public.equipment(category_id, identifier, name, qr_code)
      values ($1, 'teste-banco', 'TESTE · Banco', 'moveup:teste-banco') returning id`, [equipmentCategory.rows[0].id]);
    const exercise = await db.query("select id from public.exercises where slug = 'teste-prancha'");
    await db.query('insert into public.equipment_exercises(equipment_id, exercise_id) values ($1, $2)', [equipment.rows[0].id, exercise.rows[0].id]);
    const activity = await db.query("insert into public.class_activities(name) values ('TESTE · Mobilidade') returning id");
    await db.query(`insert into public.class_sessions(activity_id, starts_at, ends_at, registration_opens_at,
      registration_closes_at, cancellation_closes_at, capacity, location) values
      ($1, now() + interval '2 days', now() + interval '2 days 45 minutes', now() - interval '1 hour',
       now() + interval '2 days', now() + interval '2 days - 15 minutes', 10, 'TESTE · Sala'),
      ($1, now() + interval '3 days', now() + interval '3 days 45 minutes', now() - interval '1 hour',
       now() + interval '3 days', now() + interval '3 days - 15 minutes', 10, 'Sala normal')`, [activity.rows[0].id]);

    await asUser(db, memberA, 'aal1', async () => {
      assert.equal((await db.query("select * from public.exercises where name like 'TESTE · %'")).rows.length, 1);
      assert.equal((await db.query("select * from public.equipment where name like 'TESTE · %'")).rows.length, 1);
      assert.equal((await db.query('select * from public.equipment_exercises')).rows.length, 1);
      assert.equal((await db.query("select * from public.class_activities where name like 'TESTE · %'")).rows.length, 1);
      assert.equal((await db.query("select * from public.class_sessions where location like 'TESTE · %'")).rows.length, 1);
      await assert.rejects(db.query('select * from internal.test_accounts'));
    });
    await asUser(db, memberB, 'aal1', async () => {
      assert.equal((await db.query("select * from public.exercises where name like 'TESTE · %'")).rows.length, 0);
      assert.equal((await db.query("select * from public.equipment where name like 'TESTE · %'")).rows.length, 0);
      assert.equal((await db.query('select * from public.equipment_exercises')).rows.length, 0);
      assert.equal((await db.query("select * from public.class_activities where name like 'TESTE · %'")).rows.length, 0);
      assert.equal((await db.query("select * from public.class_sessions where location like 'TESTE · %'")).rows.length, 0);
      assert.equal((await db.query("select * from public.class_sessions where location = 'Sala normal'")).rows.length, 1);
    });
  } finally { await db.close(); }
});

test('RLS, grants and transactional reservation rules isolate accounts', async () => {
  const db = await createDatabase();
  try {
    await seedAccounts(db);

    await db.exec('set role service_role');
    try {
      await db.query(`insert into public.admin_audit_log(actor_id, action, entity_name, correlation_id)
        values ($1, 'test_action', 'account_profiles', $2)`, [admin, 'aaaaaaaa-0000-4000-8000-aaaaaaaaaaaa']);
    } finally {
      await db.exec('reset role');
    }

    await db.exec('set role anon');
    await assert.rejects(db.query('select * from public.account_profiles'));
    await db.exec('reset role');

    await asUser(db, memberA, 'aal1', async () => {
      const { rows } = await db.query('select user_id from public.account_profiles');
      assert.deepEqual(rows.map((row) => row.user_id), [memberA]);
      await db.query('insert into public.user_preferences(user_id, theme) values ($1, $2)', [memberA, 'light']);
      const booked = await db.query('select public.book_class($1) as id', [classId]);
      const repeated = await db.query('select public.book_class($1) as id', [classId]);
      assert.equal(booked.rows[0].id, repeated.rows[0].id);
    });

    await asUser(db, memberB, 'aal1', async () => {
      const { rows } = await db.query('select * from public.class_reservations');
      assert.equal(rows.length, 0);
      assert.equal((await db.query('select * from public.user_preferences')).rows.length, 0);
      assert.equal((await db.query("update public.user_preferences set theme = 'dark' where user_id = $1", [memberA])).affectedRows, 0);
      await assert.rejects(db.query('insert into public.user_preferences(user_id) values ($1)', [memberA]));
      await assert.rejects(db.query('select public.book_class($1)', [classId]), /class_full/);
      await assert.rejects(db.query('insert into public.account_roles(user_id, role) values ($1, $2)', [memberB, 'admin']));
    });
    await asUser(db, admin, 'aal2', async () => {
      const { rows } = await db.query('select user_id from public.account_profiles');
      assert.deepEqual(rows.map((row) => row.user_id), [admin], 'a função admin no cliente não contorna RLS');
    });

    await asUser(db, memberA, 'aal1', async () => {
      assert.equal((await db.query('select public.cancel_class($1) as cancelled', [classId])).rows[0].cancelled, true);
      assert.equal((await db.query('select public.cancel_class($1) as cancelled', [classId])).rows[0].cancelled, false);
    });
    await asUser(db, memberB, 'aal1', async () => {
      await db.query('select public.book_class($1)', [classId]);
    });
    await asUser(db, memberA, 'aal1', async () => {
      assert.equal((await db.query('select public.watch_class($1) as watching', [classId])).rows[0].watching, true);
    });
    await asUser(db, memberB, 'aal1', async () => {
      await db.query('select public.cancel_class($1)', [classId]);
    });
    const { rows: count } = await db.query('select confirmed_count from public.class_sessions where id = $1', [classId]);
    assert.equal(count[0].confirmed_count, 0);
    const { rows: watch } = await db.query('select * from public.class_waitlist where class_id = $1', [classId]);
    assert.equal(watch.length, 1, 'a vaga não inscreve automaticamente quem pediu aviso');
    await db.query("update public.account_profiles set status = 'disabled' where user_id = $1", [memberB]);
    await asUser(db, memberB, 'aal1', async () => {
      assert.equal((await db.query('select * from public.class_sessions')).rows.length, 0);
      await assert.rejects(db.query('select public.book_class($1)', [classId]), /not_authorized/);
    });
  } finally {
    await db.close();
  }
});

test('messages require a participant, a real sender and professional MFA', async () => {
  const db = await createDatabase();
  try {
    await seedAccounts(db);
    await asUser(db, memberA, 'aal1', async () => {
      await db.query('insert into public.messages(conversation_id, body) values ($1, $2)', [conversationId, 'Mensagem fictícia']);
      await assert.rejects(db.query('insert into public.messages(conversation_id, sender_id, body) values ($1, $2, $3)', [conversationId, trainerA, 'Falsificação']));
    });
    await asUser(db, memberB, 'aal1', async () => {
      assert.equal((await db.query('select * from public.messages')).rows.length, 0);
      await assert.rejects(db.query('insert into public.messages(conversation_id, body) values ($1, $2)', [conversationId, 'Acesso indevido']));
    });
    await asUser(db, trainerA, 'aal1', async () => assert.equal((await db.query('select * from public.messages')).rows.length, 0));
    await asUser(db, trainerA, 'aal2', async () => assert.equal((await db.query('select * from public.messages')).rows.length, 1));
    await asUser(db, trainerB, 'aal2', async () => assert.equal((await db.query('select * from public.messages')).rows.length, 0));
  } finally {
    await db.close();
  }
});

test('reservation RPCs enforce server deadlines and cancelled classes', async () => {
  const db = await createDatabase();
  try {
    await seedAccounts(db);
    await db.query("update public.class_sessions set registration_closes_at = now() - interval '1 minute' where id = $1", [classId]);
    await asUser(db, memberA, 'aal1', async () => {
      await assert.rejects(db.query('select public.book_class($1)', [classId]), /registration_closed/);
    });
    await db.query("update public.class_sessions set registration_closes_at = now() + interval '2 hours' where id = $1", [classId]);
    await asUser(db, memberA, 'aal1', async () => db.query('select public.book_class($1)', [classId]));
    await db.query("update public.class_sessions set cancellation_closes_at = now() - interval '1 minute' where id = $1", [classId]);
    await asUser(db, memberA, 'aal1', async () => {
      await assert.rejects(db.query('select public.cancel_class($1)', [classId]), /cancellation_closed/);
    });
    await db.query('update public.class_sessions set cancelled = true where id = $1', [classId]);
    await asUser(db, memberA, 'aal1', async () => {
      await assert.rejects(db.query('select public.book_class($1)', [classId]), /class_cancelled/);
    });
  } finally {
    await db.close();
  }
});

test('workout history is account-scoped and immutable after completion', async () => {
  const db = await createDatabase();
  try {
    await seedAccounts(db);
    const exerciseId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    const programId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    const planId = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
    const sessionId = '66666666-6666-4666-8666-666666666666';
    const performedId = '77777777-7777-4777-8777-777777777777';
    await db.query('insert into public.exercises(id, slug, name) values ($1, $2, $3)', [exerciseId, 'sample-exercise', 'Exercício fictício']);
    await db.query('insert into public.training_programs(id, member_id, prescribed_by, title) values ($1, $2, $3, $4)', [programId, memberA, trainerA, 'Programa fictício']);
    await db.query('insert into public.training_plans(id, program_id, title) values ($1, $2, $3)', [planId, programId, 'Plano fictício']);

    await asUser(db, memberB, 'aal1', async () => {
      assert.equal((await db.query('select * from public.training_plans')).rows.length, 0);
      await assert.rejects(db.query(`insert into public.workout_sessions(id, member_id, plan_id, source, snapshot_title, started_at)
        values ($1, $2, $3, 'plan', 'Falsificado', now())`, [sessionId, memberA, planId]));
    });
    await asUser(db, memberA, 'aal1', async () => {
      await db.query(`insert into public.workout_sessions(id, member_id, plan_id, source, snapshot_title, started_at)
        values ($1, $2, $3, 'plan', 'Plano fictício', now())`, [sessionId, memberA, planId]);
      await db.query('insert into public.workout_exercises(id, session_id, member_id, exercise_id, snapshot_name, position) values ($1,$2,$3,$4,$5,1)',
        [performedId, sessionId, memberA, exerciseId, 'Exercício fictício']);
      await db.query(`insert into public.workout_sets(id, session_id, member_id, workout_exercise_id, set_number, repetitions, load_kg, recorded_at)
        values ($1,$2,$3,$4,1,10,20,now())`, ['88888888-8888-4888-8888-888888888888', sessionId, memberA, performedId]);
      await db.query(`update public.workout_sessions set status = 'completed', completed_at = now() where id = $1`, [sessionId]);
      await assert.rejects(db.query(`insert into public.workout_sets(id, session_id, member_id, workout_exercise_id, set_number, repetitions, load_kg, recorded_at)
        values ($1,$2,$3,$4,2,10,25,now())`, ['99999999-9999-4999-8999-999999999999', sessionId, memberA, performedId]), /workout_closed/);
      assert.equal((await db.query(`update public.workout_sessions set snapshot_title = 'Alterado' where id = $1`, [sessionId])).affectedRows, 0);
      assert.equal((await db.query('select snapshot_title from public.workout_sessions where id = $1', [sessionId])).rows[0].snapshot_title, 'Plano fictício');
    });
    await asUser(db, memberB, 'aal1', async () => assert.equal((await db.query('select * from public.workout_sessions')).rows.length, 0));
    await asUser(db, trainerA, 'aal2', async () => assert.equal((await db.query('select * from public.workout_sessions')).rows.length, 1));
    await asUser(db, trainerB, 'aal2', async () => assert.equal((await db.query('select * from public.workout_sessions')).rows.length, 0));
  } finally {
    await db.close();
  }
});

test('notification state and private files do not cross accounts', async () => {
  const db = await createDatabase();
  try {
    await seedAccounts(db);
    const notificationA = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
    const notificationB = 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb';
    await db.query(`insert into public.notification_deliveries(id, user_id, source_key, category, title)
      values ($1,$2,'test:1','gym','Aviso fictício'),($3,$4,'test:1','gym','Aviso fictício')`,
    [notificationA, memberA, notificationB, memberB]);
    await db.query('insert into storage.objects(bucket_id, name) values ($1, $2)', ['avatars', `${memberA}/avatar.jpg`]);
    await asUser(db, memberA, 'aal1', async () => {
      await db.query('update public.notification_deliveries set hidden_at = now() where id = $1', [notificationA]);
      await assert.rejects(db.query('update public.notification_deliveries set title = $1 where id = $2', ['Forjado', notificationA]));
      assert.equal((await db.query("select * from storage.objects where bucket_id = 'avatars'")).rows.length, 1);
    });
    await asUser(db, memberB, 'aal1', async () => {
      const { rows } = await db.query('select hidden_at from public.notification_deliveries');
      assert.equal(rows.length, 1);
      assert.equal(rows[0].hidden_at, null);
      assert.equal((await db.query("select * from storage.objects where bucket_id = 'avatars'")).rows.length, 0);
    });
  } finally {
    await db.close();
  }
});

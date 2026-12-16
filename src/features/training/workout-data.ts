import { randomUUID } from 'expo-crypto';
import type { MemberClient } from '@/features/use-member-data';
import { loadAssignedPlans } from './assigned-plans';
import { type EquipmentExercise, type ScannedEquipment } from './catalog';
import { type WorkoutEntry, type WorkoutPlan, type PlannedExercise } from './workout';
import { createWorkoutLog, identifyPlanExercises, type WorkoutLog, type LogAction } from './workout-log';

type ActiveSession = { id: string; exerciseIds: Map<string, string> };
type WorkoutData = {
  log: WorkoutLog;
  plans: WorkoutPlan[];
  catalog: EquipmentExercise[];
  machines: Map<string, ScannedEquipment>;
  session: ActiveSession | null;
};

export function initialWorkoutData(): WorkoutData {
  return { log: createWorkoutLog([]), plans: [], catalog: [], machines: new Map(), session: null };
}

export async function loadWorkout(client: MemberClient, memberId: string): Promise<WorkoutData> {
  const [exercises, equipment, sessions] = await Promise.all([
    client.from('exercises').select('id, name, muscles, description, instructions, exercise_categories(name)').eq('active', true).order('name'),
    client.from('equipment').select('name, qr_code, instructions, equipment_exercises(exercise_id)').eq('active', true),
    client.from('workout_sessions').select('*, workout_exercises(*, workout_sets(*))')
      .eq('member_id', memberId).in('status', ['in_progress', 'completed']).order('started_at', { ascending: false }).limit(200),
  ]);
  if (exercises.error || equipment.error || sessions.error) throw exercises.error ?? equipment.error ?? sessions.error;
  const catalog: EquipmentExercise[] = exercises.data.map((row) => ({
    id: row.id, name: row.name, description: row.description, steps: row.instructions, muscles: row.muscles,
    equipment: '', group: row.exercise_categories?.name ?? row.muscles[0] ?? 'Geral',
  }));
  const machines = new Map<string, ScannedEquipment>();
  for (const machine of equipment.data) {
    const linked: EquipmentExercise[] = [];
    for (const link of machine.equipment_exercises) {
      const exercise = catalog.find((item) => item.id === link.exercise_id);
      if (!exercise) continue;
      exercise.equipment ||= machine.name;
      linked.push(exercise);
    }
    machines.set(machine.qr_code, { name: machine.name, instructions: machine.instructions, exercises: linked });
  }
  const plans = await loadAssignedPlans(client, memberId, catalog);
  const log = createWorkoutLog(plans);
  let session: ActiveSession | null = null;
  for (const row of sessions.data) {
    const items = row.workout_exercises.sort((a, b) => a.position - b.position);
    const identifiers = identifyPlanExercises(items.map((item) => ({
      id: item.exercise_id, name: item.snapshot_name, muscle: '', target: 1, reps: 0, load: 0, addedByMember: item.added_by_member,
    })));
    const sets = items.flatMap((item, index) => item.workout_sets.sort((a, b) => a.set_number - b.set_number)
      .map((set) => ({ exerciseId: row.status === 'completed' ? item.exercise_id : identifiers[index].id, reps: set.repetitions, load: set.load_kg, recordedAt: Date.parse(set.recorded_at) })));
    if (row.status === 'completed' && row.completed_at) {
      log.history.push({
        id: row.id, source: row.source === 'plan' ? 'plan' : 'manual', title: row.snapshot_title,
        finishedAt: Date.parse(row.completed_at), durationSeconds: row.duration_seconds ?? 0, notes: row.notes, sets,
      });
    } else if (row.plan_id && !session && items.length) {
      const plan = plans.find((item) => item.id === row.plan_id);
      log.planId = row.plan_id;
      log.exercises = identifiers.map((item) => plan?.exercises.find((exercise) => exercise.id === item.id) ?? item);
      if (!plan) plans.push({ id: row.plan_id, title: row.snapshot_title, exercises: log.exercises });
      log.startedAt = Date.parse(row.started_at);
      log.sets = sets;
      log.currentExerciseId = [...sets].sort((a, b) => b.recordedAt - a.recordedAt)[0]?.exerciseId ?? items[0].exercise_id;
      session = { id: row.id, exerciseIds: new Map(items.map((item, index) => [identifiers[index].id, item.id])) };
    }
  }
  log.history.sort((a, b) => b.finishedAt - a.finishedAt);
  return { log, catalog, plans, session, machines };
}

async function complete(client: MemberClient, memberId: string, id: string, entry: WorkoutEntry) {
  await client.from('workout_sessions').update({
    status: 'completed', duration_seconds: entry.durationSeconds, completed_at: new Date(entry.finishedAt).toISOString(),
  }).eq('id', id).eq('member_id', memberId).eq('status', 'in_progress').select('id').single().throwOnError();
}

async function createSession(client: MemberClient, memberId: string, data: WorkoutData, start: number, entry?: WorkoutEntry) {
  const id = randomUUID();
  const plan = data.plans.find((item) => item.id === data.log.planId);
  const exercises: Pick<PlannedExercise, 'id' | 'catalogId' | 'name' | 'addedByMember'>[] = entry ?
    [...new Set(entry.sets.map((set) => set.exerciseId))].map((key) => ({
      id: key, name: data.catalog.find((exercise) => exercise.id === key)?.name ?? 'Exercício', addedByMember: true,
    })) : data.log.exercises;
  await client.from('workout_sessions').insert({
    id, member_id: memberId, plan_id: entry ? null : data.log.planId, source: entry ? 'manual' : 'plan',
    snapshot_title: entry?.title ?? plan?.title ?? 'Treino', started_at: new Date(start).toISOString(), notes: entry?.notes ?? '',
  }).throwOnError();
  const rows = exercises.map((item, index) => ({
    id: randomUUID(), session_id: id, member_id: memberId, exercise_id: item.catalogId ?? item.id, snapshot_name: item.name,
    position: index + 1, added_by_member: !!item.addedByMember,
  }));
  const exerciseIds = new Map(rows.map((item, index) => [exercises[index].id, item.id]));
  try {
    if (rows.length) await client.from('workout_exercises').insert(rows).throwOnError();
    if (entry) {
      const counts = new Map<string, number>();
      const sets = entry.sets.map((set) => {
        const number = (counts.get(set.exerciseId) ?? 0) + 1;
        counts.set(set.exerciseId, number);
        return {
          id: randomUUID(), session_id: id, member_id: memberId, workout_exercise_id: exerciseIds.get(set.exerciseId)!,
          set_number: number, repetitions: set.reps, load_kg: set.load, recorded_at: new Date(entry.finishedAt).toISOString(),
        };
      });
      if (sets.length) await client.from('workout_sets').insert(sets).throwOnError();
      await complete(client, memberId, id, entry);
    }
    return { id, exerciseIds };
  } catch (error) {
    await client.from('workout_sessions').update({ status: 'discarded' }).eq('id', id).eq('status', 'in_progress');
    throw error;
  }
}

export async function persistWorkout(client: MemberClient, memberId: string, data: WorkoutData, action: LogAction, log: WorkoutLog): Promise<WorkoutData> {
  let session = data.session;
  switch (action.type) {
    case 'include':
      await client.from('personal_plan_exercises').insert({
        member_id: memberId, plan_id: log.planId, exercise_id: action.exercise.id, position: log.exercises.length,
      }).throwOnError();
      break;
    case 'start':
      if (!session) session = await createSession(client, memberId, data, action.now);
      break;
    case 'set': {
      const exerciseId = session?.exerciseIds.get(action.entry.exerciseId);
      if (!session || !exerciseId) throw new Error();
      await client.from('workout_sets').insert({
        id: randomUUID(), member_id: memberId, session_id: session.id, workout_exercise_id: exerciseId,
        set_number: action.expectedCount + 1, repetitions: action.entry.reps, load_kg: action.entry.load,
        recorded_at: new Date(action.entry.recordedAt).toISOString(),
      }).throwOnError();
      break;
    }
    case 'finish':
      if (!session) throw new Error();
      await complete(client, memberId, session.id, log.history[0]);
      log.history[0] = { ...log.history[0], id: session.id };
      session = null;
      break;
    case 'manual': {
      const entry = action.entry;
      const saved = await createSession(client, memberId, data, entry.finishedAt - entry.durationSeconds * 1000, entry);
      log.history[0] = { ...entry, id: saved.id };
      break;
    }
  }
  return { ...data, log, session };
}

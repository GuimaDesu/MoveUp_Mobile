import { identifyPlanExercises } from './workout-log';
import type { MemberClient } from '@/features/use-member-data';
import type { WorkoutPlan } from './workout';
import type { EquipmentExercise } from './catalog';

export async function loadAssignedPlans(client: MemberClient, memberId: string, catalog: EquipmentExercise[]): Promise<WorkoutPlan[]> {
  const programs = await client.from('training_programs').select('id, title')
    .eq('member_id', memberId).eq('status', 'active').order('created_at', { ascending: false }).limit(20);
  if (programs.error) throw programs.error;
  if (!programs.data.length) return [];

  const programIds = programs.data.map(({ id }) => id);
  const plans = await client.from('training_plans').select('id, program_id, title, version')
    .in('program_id', programIds).eq('status', 'active').order('created_at', { ascending: false }).limit(50);
  if (plans.error) throw plans.error;
  if (!plans.data.length) return [];

  const prescribed = await client.from('prescribed_exercises')
    .select('id, plan_id, exercise_id, position, target_sets, target_reps, suggested_load_kg, rest_seconds')
    .in('plan_id', plans.data.map(({ id }) => id)).order('position', { ascending: true }).limit(500);
  if (prescribed.error) throw prescribed.error;
  const additions = await client.from('personal_plan_exercises')
    .select('plan_id, exercise_id, target_sets, target_reps').eq('member_id', memberId)
    .in('plan_id', plans.data.map(({ id }) => id)).order('position');
  if (additions.error) throw additions.error;
  const byId = new Map(catalog.map((exercise) => [exercise.id, exercise]));
  const rows = [
    ...prescribed.data.map((item) => ({ ...item, addedByMember: false })),
    ...additions.data.map((item) => ({ ...item, addedByMember: true, suggested_load_kg: null, rest_seconds: null })),
  ];
  return plans.data.map((plan) => {
    return {
      id: plan.id, title: plan.title,
      exercises: identifyPlanExercises(rows.filter((item) => item.plan_id === plan.id).map((item) => ({
        id: item.exercise_id, name: byId.get(item.exercise_id)?.name ?? 'Exercício',
        muscle: byId.get(item.exercise_id)?.group ?? '', addedByMember: item.addedByMember,
        target: item.target_sets, reps: item.target_reps ?? 0, load: item.suggested_load_kg ?? 0,
        restSeconds: item.rest_seconds,
      }))),
    };
  });
}

import { createContext, useContext, type ReactNode } from 'react';
import { useMemberData } from '@/features/use-member-data';
import type { EquipmentExercise } from './catalog';
import { initialWorkoutData, loadWorkout, persistWorkout } from './workout-data';
import { workoutLogReducer, type LogAction } from './workout-log';
import type { TrainingSet, WorkoutEntry } from './workout';

function useWorkoutState() {
  const { data, setData, run, refresh, busy, error } = useMemberData(initialWorkoutData, loadWorkout, 'os treinos');
  const { plans, log, catalog } = data;
  async function apply(action: LogAction) {
    if (busy) return false;
    const next = action.type === 'manual' && !action.entry.sets.length && !catalog.length
      ? { ...log, history: [action.entry, ...log.history] }
      : workoutLogReducer(log, action, plans);
    if (next === log) return false;
    if (action.type === 'select-plan' || action.type === 'select-exercise') {
      setData({ ...data, log: next });
      return true;
    }
    return run((client, memberId) => persistWorkout(client, memberId, data, action, next),
      'Não foi possível confirmar o registo. Atualiza o treino antes de repetir.');
  }

  return {
    ...log, busy, error, refresh, workoutPlans: plans, exerciseCatalog: catalog,
    plan: plans.find((item) => item.id === log.planId),
    findEquipment: (code: string) => data.machines.get(code.trim().toLowerCase()),
    selectPlan: (planId: string) => apply({ type: 'select-plan', planId }),
    selectWorkoutExercise: (exerciseId: string) => apply({ type: 'select-exercise', exerciseId }),
    startWorkout: (exerciseId: string) => apply({ type: 'start', exerciseId, now: Date.now() }),
    finishWorkout: () => apply({ type: 'finish', now: Date.now() }),
    includeExercise: (item: EquipmentExercise) => apply({ type: 'include', exercise: {
      id: item.id, name: item.name, muscle: item.group, target: 1, reps: 0, load: 0, addedByMember: true,
    } }),
    recordSet: (entry: TrainingSet, expectedCount: number) => apply({
      type: 'set', entry: { ...entry, recordedAt: Date.now() }, expectedCount,
    }),
    saveActivity: (entry: WorkoutEntry) => apply({ type: 'manual', entry }),
  };
}

const WorkoutContext = createContext<ReturnType<typeof useWorkoutState> | null>(null);

export function WorkoutProvider({ children }: { children: ReactNode }) {
  const value = useWorkoutState();
  return <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>;
}

export function useWorkout() {
  const value = useContext(WorkoutContext);
  if (!value) throw new Error('Workout provider is missing.');
  return value;
}

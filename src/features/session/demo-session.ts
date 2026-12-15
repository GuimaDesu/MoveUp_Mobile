import { createContext, useContext } from 'react';

import type { PlannedExercise, RecordedTrainingSet, TrainingSet, WorkoutEntry } from '@/features/training/workout';
import type { EquipmentExercise } from '@/features/training/catalog';

export const demoEmail = 'demo@moveup.test';
export const defaultDemoPassword = 'moveup-demo';

type DemoSession = {
  signIn: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<boolean>;
  changePassword: (current: string, next: string) => boolean;
  hasChangedPassword: boolean;
  signOut: () => Promise<void>;
  sets: RecordedTrainingSet[];
  planId: string;
  exercises: PlannedExercise[];
  history: WorkoutEntry[];
  includeExercise: (exercise: EquipmentExercise) => void;
  finishWorkout: () => void;
  saveActivity: (entry: WorkoutEntry) => void;
  recordSet: (entry: TrainingSet, expectedCount: number) => void;
  selectPlan: (planId: string) => void;
  selectWorkoutExercise: (exerciseId: string) => void;
  startWorkout: (exerciseId: string) => void;
  currentExerciseId: string | null;
  startedAt: number | null;
};

export const DemoSessionContext = createContext<DemoSession | null>(null);

export function useDemoSession() {
  const session = useContext(DemoSessionContext);
  if (!session) {
    throw new Error('Demo session provider is missing.');
  }
  return session;
}

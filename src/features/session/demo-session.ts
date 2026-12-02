import { createContext, useContext } from 'react';

import type { RecordedTrainingSet, TrainingSet } from '@/features/training/workout';

type DemoSession = {
  signIn: () => void;
  signOut: () => void;
  sets: RecordedTrainingSet[];
  recordSet: (entry: TrainingSet, expectedCount: number) => void;
  startWorkout: () => void;
  startedAt: number | null;
  lastRecordedAt: number | null;
};

export const DemoSessionContext = createContext<DemoSession | null>(null);

export function useDemoSession() {
  const session = useContext(DemoSessionContext);
  if (!session) {
    throw new Error('Demo session provider is missing.');
  }
  return session;
}

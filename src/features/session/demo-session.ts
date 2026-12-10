import { createContext, useContext } from 'react';

import type { RecordedTrainingSet, TrainingSet } from '@/features/training/workout';

export const demoEmail = 'demo@moveup.test';
export const defaultDemoPassword = 'moveup-demo';

type DemoSession = {
  signIn: () => void;
  signInWithPassword: (email: string, password: string) => boolean;
  changePassword: (current: string, next: string) => boolean;
  hasChangedPassword: boolean;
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

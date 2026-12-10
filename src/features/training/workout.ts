export const workout = {
  title: 'Push Day A',
  exercises: [
    { id: 'bench-press', name: 'Supino reto', muscle: 'Peito', target: 4, reps: 10, load: 20 },
    { id: 'shoulder-press', name: 'Press de ombros', muscle: 'Ombros', target: 4, reps: 8, load: 10 },
    { id: 'lateral-raise', name: 'Elevações laterais', muscle: 'Ombros', target: 3, reps: 15, load: 4 },
    { id: 'triceps-pushdown', name: 'Tríceps na polia', muscle: 'Tríceps', target: 3, reps: 12, load: 10 },
  ],
};

export type PlannedExercise = (typeof workout.exercises)[number] & { addedByMember?: boolean };

export type WorkoutEntry = {
  id: string;
  source: 'plan' | 'manual';
  title: string;
  finishedAt: number;
  durationSeconds: number;
  notes: string;
  sets: TrainingSet[];
};

export type TrainingSet = {
  exerciseId: string;
  reps: number;
  load: number;
};

export type RecordedTrainingSet = TrainingSet & {
  recordedAt: number;
};

export function appendTrainingSet(
  sets: RecordedTrainingSet[],
  entry: RecordedTrainingSet,
  expectedCount: number,
): RecordedTrainingSet[] {
  const count = sets.filter((set) => set.exerciseId === entry.exerciseId).length;
  return count === expectedCount ? [...sets, entry] : sets;
}

export function parseTrainingSet(
  exerciseId: string,
  repetitions: string,
  weight: string,
): TrainingSet | null {
  const reps = Number(repetitions.trim());
  const load = Number(weight.trim().replace(',', '.'));

  if (
    !/^\d+$/.test(repetitions.trim()) ||
    !/^\d+(?:[.,]\d{1,2})?$/.test(weight.trim()) ||
    reps < 1 ||
    reps > 999 ||
    load > 1000
  ) {
    return null;
  }

  return { exerciseId, reps, load };
}

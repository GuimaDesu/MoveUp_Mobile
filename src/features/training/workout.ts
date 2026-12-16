export type PlannedExercise = {
  id: string;
  catalogId?: string;
  name: string;
  muscle: string;
  target: number;
  reps: number;
  load: number;
  addedByMember?: boolean;
  restSeconds?: number | null;
};

export type WorkoutPlan = {
  id: string;
  title: string;
  exercises: PlannedExercise[];
};

export const workoutPlans: WorkoutPlan[] = [
  {
    id: 'plan-a',
    title: 'Treino A · Peito e ombros',
    exercises: [
      { id: 'bench-press', name: 'Supino reto', muscle: 'Peito', target: 4, reps: 10, load: 20 },
      { id: 'shoulder-press', name: 'Press de ombros', muscle: 'Ombros', target: 4, reps: 8, load: 10 },
      { id: 'lateral-raise', name: 'Elevações laterais', muscle: 'Ombros', target: 3, reps: 15, load: 4 },
      { id: 'triceps-pushdown', name: 'Tríceps na polia', muscle: 'Tríceps', target: 3, reps: 12, load: 10 },
    ],
  },
  {
    id: 'plan-b',
    title: 'Treino B · Costas e braços',
    exercises: [
      { id: 'lat-pulldown', name: 'Puxada à frente', muscle: 'Costas', target: 4, reps: 10, load: 20 },
      { id: 'seated-row', name: 'Remada sentada', muscle: 'Costas', target: 4, reps: 10, load: 20 },
      { id: 'biceps-curl', name: 'Curl de bíceps', muscle: 'Bíceps', target: 3, reps: 12, load: 8 },
      { id: 'triceps-pushdown', name: 'Tríceps na polia', muscle: 'Tríceps', target: 3, reps: 12, load: 10 },
    ],
  },
  {
    id: 'plan-c',
    title: 'Treino C · Pernas',
    exercises: [
      { id: 'squat', name: 'Agachamento', muscle: 'Pernas', target: 4, reps: 8, load: 20 },
      { id: 'leg-press', name: 'Leg Press 45°', muscle: 'Pernas', target: 4, reps: 10, load: 40 },
      { id: 'leg-extension', name: 'Extensão de pernas', muscle: 'Pernas', target: 3, reps: 12, load: 20 },
      { id: 'leg-curl', name: 'Flexão de pernas', muscle: 'Pernas', target: 3, reps: 12, load: 15 },
    ],
  },
];

export const workout = workoutPlans[0];

export function getWorkoutPlan(id: string) {
  return workoutPlans.find((plan) => plan.id === id) ?? workout;
}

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

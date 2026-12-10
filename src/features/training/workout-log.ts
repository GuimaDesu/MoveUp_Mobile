import { appendTrainingSet, workout, type PlannedExercise, type RecordedTrainingSet, type WorkoutEntry } from './workout.ts';

type WorkoutLog = {
  startedAt: number | null;
  currentExerciseId: string | null;
  sets: RecordedTrainingSet[];
  exercises: PlannedExercise[];
  history: WorkoutEntry[];
};

export const initialWorkoutLog: WorkoutLog = {
  startedAt: null, currentExerciseId: null, sets: [], exercises: workout.exercises, history: [],
};

type LogAction =
  | { type: 'start'; exerciseId: string; now: number }
  | { type: 'set'; entry: RecordedTrainingSet; expectedCount: number }
  | { type: 'include'; exercise: PlannedExercise }
  | { type: 'finish'; now: number }
  | { type: 'manual'; entry: WorkoutEntry }
  | { type: 'reset' };

export function workoutLogReducer(state: WorkoutLog, action: LogAction): WorkoutLog {
  switch (action.type) {
    case 'start':
      if (state.currentExerciseId === action.exerciseId || !state.exercises.some(({ id }) => id === action.exerciseId)) return state;
      return { ...state, startedAt: state.startedAt ?? action.now, currentExerciseId: action.exerciseId };
    case 'include':
      return state.exercises.some(({ id }) => id === action.exercise.id)
        ? state : { ...state, exercises: [...state.exercises, action.exercise] };
    case 'set': {
      if (state.startedAt === null || !state.exercises.some(({ id }) => id === action.entry.exerciseId)) return state;
      const sets = appendTrainingSet(state.sets, action.entry, action.expectedCount);
      return sets === state.sets ? state : { ...state, sets };
    }
    case 'finish': {
      if (state.startedAt === null || !state.sets.length) return state;
      const entry: WorkoutEntry = {
        id: 'plan-' + state.startedAt, source: 'plan', title: workout.title,
        durationSeconds: Math.max(0, Math.round((action.now - state.startedAt) / 1000)),
        finishedAt: action.now, notes: '', sets: state.sets,
      };
      return { ...initialWorkoutLog, history: [entry, ...state.history] };
    }
    case 'manual':
      if (!action.entry.sets.length || state.history.some(({ id }) => id === action.entry.id)) return state;
      return { ...state, history: [action.entry, ...state.history] };
    case 'reset':
      return initialWorkoutLog;
  }
}

// Compare session bests, so several sets in one workout count as one observation.
export function exerciseProgress(history: WorkoutEntry[]) {
  const bests = new Map<string, number[]>();
  for (const entry of [...history].sort((a, b) => a.finishedAt - b.finishedAt)) {
    const session = new Map<string, number>();
    for (const set of entry.sets) session.set(set.exerciseId, Math.max(set.load, session.get(set.exerciseId) ?? 0));
    for (const [id, load] of session) {
      const previous = bests.get(id) ?? [];
      previous.push(load);
      bests.set(id, previous);
    }
  }
  return [...bests].filter(([, values]) => values.length >= 2).map(([id, values]) => ({
    id, best: Math.max(...values), change: values[values.length - 1] - values[0],
  }));
}


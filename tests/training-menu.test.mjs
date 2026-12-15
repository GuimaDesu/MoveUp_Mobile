import test from 'node:test';
import assert from 'node:assert/strict';
import { radialLayout } from '../src/features/main/training-actions.ts';
import { exerciseProgress, initialWorkoutLog, workoutLogReducer } from '../src/features/training/workout-log.ts';

test('five symmetric actions share the upper semicircle and fit common safe areas', () => {
  for (const [width, height] of [[320, 420], [375, 640], [844, 218], [1024, 1000]]) {
    const { points, radius, targetWidth: w, targetHeight: h } = radialLayout(width, height);
    assert.deepEqual(points.map((p) => p.id), ['scanner', 'exercises', 'training', 'history', 'activity']);
    for (const [i, p] of points.entries()) {
      assert.ok(Math.abs(Math.hypot(p.x, p.y) - radius * 0.75) < 0.001);
      assert.ok(Math.abs(p.x + points[4 - i].x) < 0.001);
      assert.ok(Math.abs(p.x) + w / 2 <= width / 2 && p.y + h / 2 <= 0);
      assert.ok(-p.y + h / 2 <= height && w >= 44 && h >= 44);
      for (const other of points.slice(i + 1)) assert.ok(Math.abs(p.x - other.x) >= w || Math.abs(p.y - other.y) >= h);
    }
  }
});

test('finishing a plan archives recorded sets once; manual entries leave the running workout intact', () => {
  const started = workoutLogReducer(initialWorkoutLog, { type: 'start', exerciseId: 'bench-press', now: 1000 });
  const resumed = workoutLogReducer(started, { type: 'start', exerciseId: 'shoulder-press', now: 1500 });
  assert.equal(resumed.startedAt, 1000);
  assert.equal(resumed.currentExerciseId, 'shoulder-press');
  const entry = { exerciseId: 'bench-press', reps: 8, load: 12, recordedAt: 2000 };
  const set = { type: 'set', entry, expectedCount: 0 };
  const recorded = workoutLogReducer(started, set);
  assert.deepEqual(workoutLogReducer(recorded, set), recorded);
  const manual = { type: 'manual', entry: { source: 'manual', id: 'm1', title: 'Livre', notes: '', durationSeconds: 100, finishedAt: 3000, sets: [{ ...entry, load: 10 }] } };
  const mixed = workoutLogReducer(recorded, manual);
  assert.equal(workoutLogReducer(mixed, manual), mixed);
  assert.equal(mixed.sets, recorded.sets);
  const finished = workoutLogReducer(mixed, { type: 'finish', now: 5000 });
  assert.equal(finished.startedAt, null);
  assert.equal(finished.history[0].durationSeconds, 4);
  assert.deepEqual(finished.history[0].sets, [entry]);
  assert.equal(workoutLogReducer(finished, { type: 'finish', now: 6000 }), finished);
  assert.deepEqual(exerciseProgress(finished.history), [{ id: 'bench-press', best: 12, change: 2 }]);
  assert.equal(workoutLogReducer(finished, { type: 'reset' }), initialWorkoutLog);
});

test('adding a catalogue exercise preserves sets and never duplicates the plan', () => {
  const exercise = { id: 'leg-press', name: 'Leg Press', muscle: 'Pernas', target: 1, reps: 1, load: 0 };
  const extended = workoutLogReducer(initialWorkoutLog, { type: 'include', exercise });
  assert.equal(extended.exercises.at(-1), exercise);
  assert.equal(workoutLogReducer(extended, { type: 'include', exercise }), extended);
  const switched = workoutLogReducer(extended, { type: 'select-plan', planId: 'plan-b' });
  assert.ok(!switched.exercises.some(({ id }) => id === exercise.id));
  assert.deepEqual(workoutLogReducer(switched, { type: 'select-plan', planId: 'plan-a' }).exercises, extended.exercises);
});

test('browsing a plan does not start it and an explicitly timed session can finish without sets', () => {
  const plan = workoutLogReducer(initialWorkoutLog, { type: 'select-plan', planId: 'plan-c' });
  assert.equal(plan.planId, 'plan-c');
  assert.equal(plan.startedAt, null);
  assert.equal(workoutLogReducer(plan, { type: 'select-exercise', exerciseId: 'leg-press' }), plan);
  const started = workoutLogReducer(plan, { type: 'start', exerciseId: 'leg-press', now: 1000 });
  const resumed = workoutLogReducer(started, { type: 'select-exercise', exerciseId: 'squat' });
  assert.equal(resumed.startedAt, 1000);
  assert.equal(resumed.currentExerciseId, 'squat');
  assert.equal(workoutLogReducer(resumed, { type: 'select-plan', planId: 'plan-a' }), resumed);
  const finished = workoutLogReducer(resumed, { type: 'finish', now: 61_000 });
  assert.equal(finished.startedAt, null);
  assert.equal(finished.planId, 'plan-c');
  assert.equal(finished.history[0].title, 'Treino C · Pernas');
  assert.equal(finished.history[0].durationSeconds, 60);
  assert.deepEqual(finished.history[0].sets, []);
});


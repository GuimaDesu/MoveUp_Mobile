import assert from 'node:assert/strict';
import test from 'node:test';
import { initialClassSchedule } from '../src/features/classes/class-schedule.ts';
import { initialTracking, makeConversation } from '../src/features/main/tracking-message-data.ts';
import { loadProgress, weeklyProgress } from '../src/features/main/dashboard-data.ts';
import { createWorkoutLog, identifyPlanExercises, workoutLogReducer } from '../src/features/training/workout-log.ts';
import { workoutPlans } from '../src/features/training/workout.ts';

const now = new Date(2026, 11, 16, 8);

test('empty member state does not invent local classes, conversations or training data', () => {
  assert.ok(Object.values(initialTracking()).every((list) => !list.length));
  assert.ok(Object.values(initialClassSchedule()).every((list) => !list.length));
  const log = createWorkoutLog([]);
  assert.deepEqual(log.exercises, []);
  assert.equal(log.startedAt, null);
  assert.deepEqual(log.history, []);
});

test('missing member data never falls back to test reservations, messages or plans', () => {
  assert.ok(Object.values(initialTracking()).every((list) => !list.length));
  assert.ok(Object.values(initialClassSchedule()).every((list) => !list.length));
  const empty = createWorkoutLog([]);
  assert.deepEqual(empty.exercises, []);
  assert.equal(empty.planId, '');
  assert.equal(workoutLogReducer(empty, { type: 'select-plan', planId: 'plan-a' }, []), empty);
  assert.deepEqual(loadProgress([], []).values, []);
  assert.equal(weeklyProgress([], null, now).days, 0);
});

test('the selected member plan and its title survive a workout without using the sample catalogue', () => {
  const plans = [{ id: 'one', title: 'Plano individual', exercises: [{ id: 'x', name: 'Teste', target: 1 }] }];
  const active = workoutLogReducer(createWorkoutLog(plans), { type: 'start', exerciseId: 'x', now: 100 }, plans);
  const finished = workoutLogReducer(active, { type: 'finish', now: 1100 }, plans);
  assert.equal(finished.history[0].title, plans[0].title);
  assert.equal(finished.history[0].durationSeconds, 1);
  assert.deepEqual(createWorkoutLog(workoutPlans).history, []);
});

test('dashboard counts distinct training days since Monday and one best load per session', () => {
  const history = [
    { finishedAt: new Date(2026, 11, 15, 17).getTime(), sets: [{ exerciseId: 'x', load: 12 }, { exerciseId: 'x', load: 9 }] },
    { finishedAt: new Date(2026, 11, 15, 8).getTime(), sets: [{ exerciseId: 'x', load: 10 }] },
    { finishedAt: new Date(2026, 11, 13, 17).getTime(), sets: [{ exerciseId: 'x', load: 8 }] },
  ];
  const week = weeklyProgress(history, { goals: '', schedule: { monday: 'training', tuesday: 'training', wednesday: 'rest' } }, now);
  assert.equal(week.total, 2);
  assert.equal(week.value, '1/2');
  const chart = loadProgress(history, [{ id: 'x', name: 'Teste' }]);
  assert.deepEqual(chart.values, [8, 10, 12]);
  assert.equal(chart.record, '12 kg');
});

test('conversations reflect the most recent reply and preserve the other unread messages', () => {
  const original = makeConversation('trainer', true, [
    { id: 'first', body: 'Plano atualizado.', sentAt: 1, mine: false, unread: true },
  ], 'Treinador');
  const reply = { id: 'reply', mine: true, sentAt: Date.now(), body: 'Obrigado!', unread: false };
  const chat = makeConversation(original.id, true, [...original.messages, reply], original.name);
  assert.equal(chat.unread, true);
  assert.equal(chat.message, reply.body);
  assert.equal(original.messages.length, 1);
});

test('two positions of one exercise keep separate sets but share their history', () => {
  const repeated = { id: 'squat', target: 1 };
  const exercises = identifyPlanExercises([repeated, repeated]);
  assert.notEqual(exercises[0].id, exercises[1].id);
  const plans = [{ id: 'p', title: 'Plano', exercises }];
  let log = workoutLogReducer(createWorkoutLog(plans), { type: 'start', exerciseId: 'squat', now: 1 }, plans);
  for (const exercise of exercises) {
    log = workoutLogReducer(log, { type: 'set', expectedCount: 0,
      entry: { exerciseId: exercise.id, reps: 10, load: 5, recordedAt: 2 } }, plans);
  }
  assert.equal(log.sets.length, 2);
  const completed = workoutLogReducer(log, { type: 'finish', now: 5000 }, plans);
  assert.deepEqual(completed.history[0].sets.map((set) => set.exerciseId), ['squat', 'squat']);
});

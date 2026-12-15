import assert from 'node:assert/strict';
import test from 'node:test';

import { findEquipment, searchExercises } from '../src/features/training/catalog.ts';
import { appendTrainingSet, parseTrainingSet } from '../src/features/training/workout.ts';

test('a repeated submission cannot save the same set twice or restart rest', () => {
  const first = { exerciseId: 'bench-press', reps: 10, load: 20, recordedAt: 1000 };
  const sets = appendTrainingSet([], first, 0);

  assert.deepEqual(sets, [first]);
  assert.equal(appendTrainingSet(sets, { ...first, recordedAt: 2000 }, 0), sets);
  assert.equal(sets.at(-1).recordedAt, 1000);
  assert.equal(appendTrainingSet(sets, { ...first, recordedAt: 3000 }, 1).length, 2);
  assert.equal(appendTrainingSet(sets, { ...first, exerciseId: 'shoulder-press' }, 0).length, 2);
});

test('training input accepts a decimal comma and rejects invalid sets', () => {
  assert.deepEqual(parseTrainingSet('bench-press', '10', ' 2,50 '), {
    exerciseId: 'bench-press', reps: 10, load: 2.5,
  });
  assert.equal(parseTrainingSet('bench-press', '1', '0')?.load, 0);
  for (const [reps, load] of [['0', '20'], ['10,5', '20'], ['10', '-1'], ['10', '1000,01'], ['10', '2,555']]) {
    assert.equal(parseTrainingSet('bench-press', reps, load), null);
  }
});

test('equipment only matches registered QR codes and search ignores accents', () => {
  assert.equal(findEquipment(' MOVEUP:LEG-PRESS ')?.id, 'leg-press');
  assert.equal(findEquipment('https://example.test/leg-press'), undefined);
  assert.equal(findEquipment('moveup:unknown'), undefined);
  assert.deepEqual(searchExercises('quadriceps maquina', 'Pernas').map(({ id }) => id), ['leg-press', 'leg-extension']);
  assert.equal(searchExercises('triceps', 'Costas').length, 0);
});

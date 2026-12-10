import assert from 'node:assert/strict';
import test from 'node:test';

import {
  emptyTrainingProfile,
  parseTrainingMetric,
  readTrainingProfile,
  toggleScheduleDay,
} from '../src/features/profile/training-profile.ts';

test('training metrics accept Portuguese decimals and optional fields', () => {
  assert.equal(parseTrainingMetric(' 72,5 '), 72.5);
  assert.equal(parseTrainingMetric('175.5'), 175.5);
  assert.equal(parseTrainingMetric(''), null);
  assert.equal(parseTrainingMetric('24,5', true), undefined);
  assert.equal(parseTrainingMetric('0'), undefined);
  assert.equal(parseTrainingMetric('72 kg'), undefined);
});

test('a weekday moves between training and rest and can be cleared', () => {
  const plan = { monday: 'training', friday: 'rest' };
  const moved = toggleScheduleDay(plan, 'monday', 'rest');
  assert.deepEqual(moved, { monday: 'rest', friday: 'rest' });
  assert.deepEqual(toggleScheduleDay(moved, 'monday', 'rest'), { friday: 'rest' });
  assert.deepEqual(plan, { monday: 'training', friday: 'rest' });
});

test('an unfinished setup differs from a skipped one and saved entries are validated', () => {
  assert.equal(readTrainingProfile(null), null);
  assert.equal(readTrainingProfile('{'), null);
  assert.deepEqual(readTrainingProfile(JSON.stringify(emptyTrainingProfile)), emptyTrainingProfile);
  assert.deepEqual(readTrainingProfile(JSON.stringify({
    age: 24,
    weightKg: -1,
    goals: 'Treinar com regularidade',
    schedule: { monday: 'training', tuesday: 'rest', friday: 'unavailable', extra: 'rest' },
  })), {
    age: 24,
    weightKg: null,
    heightCm: null,
    goals: 'Treinar com regularidade',
    schedule: { monday: 'training', tuesday: 'rest' },
  });
});

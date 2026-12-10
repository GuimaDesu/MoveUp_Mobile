import assert from 'node:assert/strict';
import test from 'node:test';

import { formatDate } from '../src/features/main/dashboard-data.ts';

test('dashboard formats dates in Portuguese', () => {
  const now = new Date(2026, 11, 9, 12);
  assert.match(formatDate(now), /^Quarta-feira, 9 de dezembro$/);
});

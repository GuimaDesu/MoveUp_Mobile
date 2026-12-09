import assert from 'node:assert/strict';
import test from 'node:test';

import { demoDashboard, formatDate, getGreeting, getRelativeDayLabel } from '../src/features/main/dashboard-data.ts';

test('dashboard greeting follows the local time of day', () => {
  assert.equal(getGreeting(new Date(2026, 11, 9, 11)), 'Bom dia');
  assert.equal(getGreeting(new Date(2026, 11, 9, 12)), 'Boa tarde');
  assert.equal(getGreeting(new Date(2026, 11, 9, 19)), 'Boa noite');
});

test('dashboard formats today and upcoming commitment days in Portuguese', () => {
  const now = new Date(2026, 11, 9, 12);
  assert.equal(getRelativeDayLabel(0, now), 'Hoje');
  assert.equal(getRelativeDayLabel(1, now), 'Amanhã');
  assert.equal(getRelativeDayLabel(2, now), 'sexta-feira');
  assert.match(formatDate(now), /^Quarta-feira, 9 de dezembro$/);
});

test('rest days remain neutral and are not counted as class absences', () => {
  assert.ok(demoDashboard.activity.week.some(({ state }) => state === 'rest'));
  assert.equal(demoDashboard.activity.classesMissed, 0);
});

import assert from 'node:assert/strict';
import test from 'node:test';

import { readPreferences } from '../src/features/profile/profile-preferences.ts';

const defaultSections = [
  { id: 'entryCode', visible: true },
  { id: 'objectives', visible: true },
  { id: 'evolution', visible: true },
  { id: 'agenda', visible: true },
];

test('older profiles keep their preferences and receive the default home layout', () => {
  const saved = { displayName: 'Cliente de teste', theme: 'light', notifications: { gym: false } };
  const preferences = readPreferences(JSON.stringify(saved));

  assert.equal(preferences.displayName, saved.displayName);
  assert.equal(preferences.theme, saved.theme);
  assert.equal(preferences.notifications.gym, false);
  assert.deepEqual(preferences.homeSections, defaultSections);
});

test('home sections retain their saved order and visibility', () => {
  const homeSections = [
    { id: 'evolution', visible: true },
    { id: 'entryCode', visible: false },
    { id: 'objectives', visible: false },
  ];
  const preferences = readPreferences(JSON.stringify({ homeSections }));

  assert.deepEqual(preferences.homeSections, [...homeSections, { id: 'agenda', visible: false }]);
});

test('invalid home entries are ignored and missing sections are restored once', () => {
  const homeSections = [
    { id: 'evolution', visible: false },
    { id: 'evolution', visible: true },
    { id: 'objectives', visible: 'false' },
    { id: 'oldSection', visible: true },
    null,
  ];
  const preferences = readPreferences(JSON.stringify({ homeSections }));

  assert.deepEqual(preferences.homeSections, [
    { id: 'evolution', visible: false },
    { id: 'entryCode', visible: true },
    { id: 'objectives', visible: true },
    { id: 'agenda', visible: false },
  ]);
});

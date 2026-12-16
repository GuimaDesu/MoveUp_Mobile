import assert from 'node:assert/strict';
import test from 'node:test';

import { findDashboardDrop, moveDashboardSection } from '../src/features/main/dashboard-arrangement.ts';

const sections = [
  { id: 'entryCode', visible: true },
  { id: 'objectives', visible: true },
  { id: 'evolution', visible: false },
];

const zones = {
  visible: { x: 0, y: 30, width: 300, height: 100 },
  hidden: { x: 0, y: 160, width: 300, height: 100 },
};

const tiles = [
  { id: 'entryCode', visible: true, index: 0, x: 8, y: 38, width: 136, height: 84 },
  { id: 'objectives', visible: true, index: 1, x: 156, y: 38, width: 136, height: 84 },
  { id: 'evolution', visible: false, index: 0, x: 8, y: 168, width: 136, height: 84 },
];

test('dropping on a tile in the same group takes its position', () => {
  const drop = findDashboardDrop(250, 80, true, 0, zones, tiles);
  assert.deepEqual(drop, { visible: true, index: 1 });
  assert.deepEqual(moveDashboardSection(sections, 'entryCode', drop).map(({ id }) => id), ['objectives', 'entryCode', 'evolution']);
});

test('moving to the next empty slot in the other group changes visibility and appends the tile', () => {
  const drop = findDashboardDrop(220, 212, true, 0, zones, tiles);
  assert.deepEqual(drop, { visible: false, index: 1 });
  assert.deepEqual(moveDashboardSection(sections, 'entryCode', drop), [
    { id: 'objectives', visible: true },
    { id: 'evolution', visible: false },
    { id: 'entryCode', visible: false },
  ]);
});

test('an empty group accepts a tile and a gap between groups cancels the drop', () => {
  assert.deepEqual(findDashboardDrop(160, 212, true, 0, zones, tiles.slice(0, 2)), { visible: false, index: 0 });
  assert.equal(findDashboardDrop(160, 145, true, 0, zones, tiles), null);
  assert.equal(findDashboardDrop(-10, 160, true, 0, zones, tiles), null);
});

test('dropping on the starting position keeps the existing layout', () => {
  const drop = findDashboardDrop(76, 80, true, 0, zones, tiles);
  assert.equal(moveDashboardSection(sections, 'entryCode', drop), sections);
});

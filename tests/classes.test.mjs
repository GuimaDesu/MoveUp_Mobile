import assert from 'node:assert/strict';
import test from 'node:test';

import {
  canCancelEnrollment,
  classScheduleReducer,
  createDemoClassSchedule,
  getAvailabilityStatus,
} from '../src/features/classes/class-schedule.ts';

const now = new Date(2026, 11, 9, 12, 0);

function makeClass(overrides = {}) {
  return {
    id: 'class-a',
    date: '2026-12-09',
    activity: 'Spinning',
    icon: '🚴',
    instructor: 'Miguel Santos',
    startTime: '18:30',
    durationMinutes: 45,
    description: 'Treino cardiovascular em bicicleta estática.',
    muscles: ['Quadríceps', 'Glúteos'],
    participants: 16,
    capacity: 20,
    registrationOpensAt: new Date(2026, 11, 8, 18, 30).toISOString(),
    registrationClosesAt: new Date(2026, 11, 9, 18, 30).toISOString(),
    cancellationClosesAt: new Date(2026, 11, 9, 18, 15).toISOString(),
    ...overrides,
  };
}

function makeState(session, extra = {}) {
  return { classes: [session], enrolledClassIds: [], waitlistedClassIds: [], notices: [], ...extra };
}

test('demo schedule has two weeks of local dates and an initial future reservation', () => {
  const state = createDemoClassSchedule(now);
  assert.equal(new Set(state.classes.map((session) => session.date)).size, 14);
  assert.equal(state.enrolledClassIds.length, 1);
  assert.ok(state.classes.some((session) => session.id === state.enrolledClassIds[0]));
});

test('availability statuses distinguish capacity and time states', () => {
  assert.equal(getAvailabilityStatus(makeClass(), false, now), 'available');
  assert.equal(getAvailabilityStatus(makeClass({ participants: 18 }), false, now), 'last-spots');
  assert.equal(getAvailabilityStatus(makeClass({ participants: 20 }), false, now), 'full');
  assert.equal(getAvailabilityStatus(makeClass(), true, now), 'enrolled');
  assert.equal(getAvailabilityStatus(makeClass({ registrationClosesAt: new Date(2026, 11, 9, 11, 0).toISOString() }), false, now), 'closed');
  assert.equal(getAvailabilityStatus(makeClass({ startTime: '10:30' }), false, now), 'closed');
  assert.equal(getAvailabilityStatus(makeClass({ startTime: '12:00', durationMinutes: 60 }), false, now), 'in-progress');
  assert.equal(getAvailabilityStatus(makeClass({ cancelled: true }), false, now), 'cancelled');
});

test('booking opens exactly 24 hours before the class and closes when it starts', () => {
  const session = makeClass({
    date: '2026-12-10',
    registrationOpensAt: new Date(2026, 11, 9, 18, 30).toISOString(),
    registrationClosesAt: new Date(2026, 11, 10, 18, 30).toISOString(),
  });
  assert.equal(getAvailabilityStatus(session, false, new Date(2026, 11, 9, 18, 29, 59)), 'opens-later');
  assert.equal(getAvailabilityStatus(session, false, new Date(2026, 11, 9, 18, 30)), 'available');
  assert.equal(getAvailabilityStatus(session, false, new Date(2026, 11, 10, 18, 30)), 'in-progress');
});

test('enrollment prevents duplicates and capacity overflow', () => {
  const almostFull = makeClass({ participants: 19 });
  const initial = makeState(almostFull);
  const enrolled = classScheduleReducer(initial, { type: 'enroll', classId: almostFull.id, now });
  assert.deepEqual(enrolled.enrolledClassIds, [almostFull.id]);
  assert.equal(enrolled.classes[0].participants, 20);
  assert.equal(getAvailabilityStatus(enrolled.classes[0], true, now), 'enrolled');

  const duplicate = classScheduleReducer(enrolled, { type: 'enroll', classId: almostFull.id, now });
  assert.equal(duplicate.classes[0].participants, 20);
  assert.equal(duplicate.enrolledClassIds.length, 1);
  const atCapacity = makeClass({ participants: 20 });
  const full = classScheduleReducer(makeState(atCapacity), { type: 'enroll', classId: atCapacity.id, now });
  assert.equal(full.classes[0].participants, 20);
  assert.deepEqual(full.enrolledClassIds, []);
});

test('cancellation observes its deadline and restores a place', () => {
  const session = makeClass();
  const booked = classScheduleReducer(makeState(session), { type: 'enroll', classId: session.id, now });
  assert.equal(canCancelEnrollment(session, true, now), true);
  const cancelled = classScheduleReducer(booked, { type: 'cancel', classId: session.id, now });
  assert.equal(cancelled.classes[0].participants, 16);
  assert.deepEqual(cancelled.enrolledClassIds, []);

  const lastMoment = new Date(2026, 11, 9, 18, 15);
  assert.equal(canCancelEnrollment(session, true, lastMoment), true);
  const late = new Date(2026, 11, 9, 18, 15, 1);
  assert.equal(canCancelEnrollment(session, true, late), false);
  assert.equal(classScheduleReducer(booked, { type: 'cancel', classId: session.id, now: late }), booked);
});

test('full class alert produces a demo notice on a released place without booking automatically', () => {
  const session = makeClass({ participants: 20 });
  const waiting = classScheduleReducer(makeState(session), { type: 'toggle-waitlist', classId: session.id, now });
  assert.deepEqual(waiting.waitlistedClassIds, [session.id]);
  const notified = classScheduleReducer(waiting, {
    type: 'availability-changed', classId: session.id, participants: 19, now: new Date(2026, 11, 9, 13, 0),
  });
  assert.equal(notified.classes[0].participants, 19);
  assert.deepEqual(notified.enrolledClassIds, []);
  assert.deepEqual(notified.waitlistedClassIds, []);
  assert.equal(notified.notices[0].className, session.activity);
  assert.equal(notified.notices[0].source, 'demo');
});

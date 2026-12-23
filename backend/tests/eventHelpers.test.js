const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  isValidObjectId,
  isAuthorizedForEvent,
  computeEventMeta,
  escapeRegex,
} = require('../src/utils/eventHelpers');

describe('eventHelpers unit tests', () => {
  const admin = { _id: '507f1f77bcf86cd799439011', role: 'admin' };
  const orgA = { _id: '507f1f77bcf86cd799439012', role: 'organizer' };
  const orgB = { _id: '507f1f77bcf86cd799439013', role: 'organizer' };
  const student = { _id: '507f1f77bcf86cd799439014', role: 'student' };

  const eventOwnedByOrgA = {
    createdBy: orgA._id,
    authorizedOrganizers: [orgA._id],
  };

  it('validates MongoDB ObjectIds accurately', () => {
    assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
    assert.equal(isValidObjectId('not-an-id'), false);
    assert.equal(isValidObjectId('12345'), false);
    assert.equal(isValidObjectId(''), false);
  });

  it('enforces strict organizer authorization rules', () => {
    assert.equal(isAuthorizedForEvent(admin, eventOwnedByOrgA), true);
    assert.equal(isAuthorizedForEvent(orgA, eventOwnedByOrgA), true);
    assert.equal(isAuthorizedForEvent(orgB, eventOwnedByOrgA), false);
    assert.equal(isAuthorizedForEvent(student, eventOwnedByOrgA), false);

    const sharedEvent = {
      createdBy: admin._id,
      authorizedOrganizers: [orgB._id],
    };
    assert.equal(isAuthorizedForEvent(orgB, sharedEvent), true);
    assert.equal(isAuthorizedForEvent(orgA, sharedEvent), false);
  });

  it('computes open, full, deadline_passed, completed, and cancelled statuses', () => {
    const now = new Date('2026-12-23T12:00:00Z');
    const futureDate = new Date('2026-12-30T12:00:00Z');
    const futureDeadline = new Date('2026-12-28T12:00:00Z');
    const pastDate = new Date('2026-12-01T12:00:00Z');

    const open = computeEventMeta(
      { date: futureDate, registrationDeadline: futureDeadline, maxCapacity: 50, registeredCount: 10, status: 'published' },
      now
    );
    assert.equal(open.registrationStatus, 'open');
    assert.equal(open.availableSeats, 40);
    assert.equal(open.canRegister, true);

    const full = computeEventMeta(
      { date: futureDate, registrationDeadline: futureDeadline, maxCapacity: 50, registeredCount: 50, status: 'published' },
      now
    );
    assert.equal(full.registrationStatus, 'full');
    assert.equal(full.availableSeats, 0);
    assert.equal(full.canRegister, false);

    const deadlinePassed = computeEventMeta(
      { date: futureDate, registrationDeadline: pastDate, maxCapacity: 50, registeredCount: 5, status: 'published' },
      now
    );
    assert.equal(deadlinePassed.registrationStatus, 'deadline_passed');
    assert.equal(deadlinePassed.canRegister, false);

    const completed = computeEventMeta(
      { date: pastDate, registrationDeadline: pastDate, maxCapacity: 50, registeredCount: 25, status: 'published' },
      now
    );
    assert.equal(completed.registrationStatus, 'completed');
    assert.equal(completed.isPast, true);

    const cancelled = computeEventMeta(
      { date: futureDate, registrationDeadline: futureDeadline, maxCapacity: 50, registeredCount: 5, status: 'cancelled' },
      now
    );
    assert.equal(cancelled.registrationStatus, 'cancelled');
    assert.equal(cancelled.canRegister, false);
  });

  it('escapes regex special characters in search strings', () => {
    assert.equal(escapeRegex('C++ & AI (2026)'), 'C\\+\\+ & AI \\(2026\\)');
  });
});

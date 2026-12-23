const mongoose = require('mongoose');

function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) && new mongoose.Types.ObjectId(id).toString() === id;
}

function getIdString(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (value._id) return value._id.toString();
  return value.toString();
}

/**
 * Checks whether a user can manage a specific event.
 * - admin: can manage all events
 * - organizer: can manage ONLY events they created or are explicitly listed in authorizedOrganizers
 * - student: never authorized to manage events
 */
function isAuthorizedForEvent(user, event) {
  if (!user || !event) return false;
  if (user.role === 'admin') return true;
  if (user.role !== 'organizer') return false;

  const userId = getIdString(user);
  const creatorId = getIdString(event.createdBy);
  if (creatorId && creatorId === userId) return true;

  const organizers = Array.isArray(event.authorizedOrganizers) ? event.authorizedOrganizers : [];
  return organizers.some((org) => getIdString(org) === userId);
}

/**
 * Computes derived status and seat tracking fields for an event document.
 */
function computeEventMeta(event, now = new Date()) {
  const registeredCount = Math.max(0, Number(event.registeredCount) || 0);
  const maxCapacity = Math.max(1, Number(event.maxCapacity) || 1);
  const availableSeats = Math.max(0, maxCapacity - registeredCount);
  const eventDate = new Date(event.date);
  const deadline = new Date(event.registrationDeadline);

  const isPast = eventDate <= now;
  const isUpcoming = eventDate > now;
  const isDeadlinePassed = deadline <= now;
  const isFull = registeredCount >= maxCapacity;
  const isCancelled = event.status === 'cancelled';

  let registrationStatus = 'open';
  if (isCancelled) {
    registrationStatus = 'cancelled';
  } else if (isPast) {
    registrationStatus = 'completed';
  } else if (isDeadlinePassed) {
    registrationStatus = 'deadline_passed';
  } else if (isFull) {
    registrationStatus = 'full';
  }

  return {
    registeredCount,
    maxCapacity,
    availableSeats,
    fillPercentage: Math.min(100, Math.round((registeredCount / maxCapacity) * 100)),
    isPast,
    isUpcoming,
    isDeadlinePassed,
    isFull,
    isCancelled,
    registrationStatus,
    canRegister: registrationStatus === 'open',
  };
}

function formatEventResponse(eventDoc, options = {}) {
  const raw = typeof eventDoc.toObject === 'function' ? eventDoc.toObject() : { ...eventDoc };
  const meta = computeEventMeta(raw, options.now);

  const response = {
    ...raw,
    ...meta,
  };

  if (options.userRegistrationMap) {
    const reg = options.userRegistrationMap.get(getIdString(raw._id));
    response.isRegistered = Boolean(reg);
    response.myRegistrationId = reg ? getIdString(reg._id) : null;
  } else if (typeof options.isRegistered === 'boolean') {
    response.isRegistered = options.isRegistered;
    response.myRegistrationId = options.myRegistrationId || null;
  }

  if (options.user) {
    response.canManage = isAuthorizedForEvent(options.user, raw);
  }

  return response;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  isValidObjectId,
  getIdString,
  isAuthorizedForEvent,
  computeEventMeta,
  formatEventResponse,
  escapeRegex,
};

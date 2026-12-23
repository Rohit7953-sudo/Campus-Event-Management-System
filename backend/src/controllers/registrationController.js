const Event = require('../models/Event');
const Registration = require('../models/Registration');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const {
  isValidObjectId,
  computeEventMeta,
  formatEventResponse,
  escapeRegex,
  getIdString,
} = require('../utils/eventHelpers');

/**
 * POST /api/events/:id/register
 * Allows a student to register for an upcoming event.
 * Atomic seat reservation prevents overbooking under concurrent requests.
 */
async function registerForEvent(req, res, next) {
  const eventId = req.params.id;
  if (!isValidObjectId(eventId)) {
    return next(new ApiError(400, `Invalid event ID format: "${eventId}".`, null, 'INVALID_ID'));
  }

  let seatIncremented = false;
  try {
    const now = new Date();
    const existingEvent = await Event.findById(eventId);
    if (!existingEvent) {
      return next(new ApiError(404, 'Event not found.'));
    }

    if (existingEvent.status === 'cancelled') {
      return next(
        new ApiError(400, 'This event has been cancelled and is no longer accepting registrations.', null, 'EVENT_CANCELLED')
      );
    }

    if (new Date(existingEvent.date) <= now) {
      return next(
        new ApiError(400, 'This event has already occurred. Registration is closed.', null, 'EVENT_PAST')
      );
    }

    if (new Date(existingEvent.registrationDeadline) <= now) {
      return next(
        new ApiError(400, 'The registration deadline for this event has passed.', null, 'DEADLINE_PASSED')
      );
    }

    // Check duplicate active registration before reserving a seat
    const duplicate = await Registration.findOne({
      event: eventId,
      student: req.user._id,
      status: 'confirmed',
    });
    if (duplicate) {
      return next(
        new ApiError(409, 'You are already registered for this event.', null, 'DUPLICATE_REGISTRATION')
      );
    }

    if (existingEvent.registeredCount >= existingEvent.maxCapacity) {
      return next(
        new ApiError(409, 'This event is full. No seats are currently available.', null, 'EVENT_FULL')
      );
    }

    // Atomically increment registeredCount only if open, before deadline, and seats remain
    const reservedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        status: 'published',
        date: { $gt: now },
        registrationDeadline: { $gt: now },
        $expr: { $lt: ['$registeredCount', '$maxCapacity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!reservedEvent) {
      const latest = await Event.findById(eventId);
      if (!latest) return next(new ApiError(404, 'Event not found.'));
      if (latest.status === 'cancelled') {
        return next(new ApiError(400, 'This event has been cancelled.', null, 'EVENT_CANCELLED'));
      }
      if (new Date(latest.date) <= now) {
        return next(new ApiError(400, 'This event has already occurred.', null, 'EVENT_PAST'));
      }
      if (new Date(latest.registrationDeadline) <= now) {
        return next(new ApiError(400, 'The registration deadline has passed.', null, 'DEADLINE_PASSED'));
      }
      return next(
        new ApiError(409, 'This event is full. No seats are currently available.', null, 'EVENT_FULL')
      );
    }

    seatIncremented = true;

    const registration = await Registration.create({
      event: eventId,
      student: req.user._id,
      status: 'confirmed',
      registeredAt: now,
      notes: req.body?.notes ? String(req.body.notes).trim() : '',
    });

    await registration.populate({
      path: 'event',
      select: 'title description category tags level venue date endTime registrationDeadline maxCapacity registeredCount learningHours organizerName status',
    });

    return res.status(201).json({
      success: true,
      message: `Successfully registered for "${reservedEvent.title}".`,
      data: {
        ...registration.toObject(),
        event: formatEventResponse(registration.event, {
          now,
          isRegistered: true,
          myRegistrationId: registration._id.toString(),
        }),
      },
    });
  } catch (err) {
    // Roll back seat count if creating the registration document failed (e.g., concurrent duplicate 11000)
    if (seatIncremented) {
      await Event.findOneAndUpdate(
        { _id: eventId, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } }
      ).catch(() => {});
    }
    return next(err);
  }
}

/**
 * GET /api/registrations/my
 * Returns only the authenticated student's own registrations.
 */
async function getMyRegistrations(req, res, next) {
  try {
    const { status = 'all' } = req.query;
    const filter = { student: req.user._id };

    if (status === 'confirmed' || status === 'cancelled') {
      filter.status = status;
    }

    const registrations = await Registration.find(filter)
      .populate('event')
      .sort({ registeredAt: -1 });

    const now = new Date();
    let upcomingRegistered = 0;
    let completedEvents = 0;
    let learningHours = 0;
    let cancelledRegistrations = 0;

    const formatted = registrations
      .filter((reg) => reg.event !== null)
      .map((reg) => {
        const eventMeta = computeEventMeta(reg.event, now);
        if (reg.status === 'confirmed') {
          if (eventMeta.isPast && reg.event.status === 'published') {
            completedEvents += 1;
            learningHours += Number(reg.event.learningHours) || 0;
          } else if (eventMeta.isUpcoming && reg.event.status === 'published') {
            upcomingRegistered += 1;
          }
        } else {
          cancelledRegistrations += 1;
        }

        const canCancel = reg.status === 'confirmed' && eventMeta.isUpcoming;

        return {
          ...reg.toObject(),
          canCancel,
          event: formatEventResponse(reg.event, {
            now,
            isRegistered: reg.status === 'confirmed',
            myRegistrationId: reg.status === 'confirmed' ? reg._id.toString() : null,
          }),
        };
      });

    return res.status(200).json({
      success: true,
      data: formatted,
      stats: {
        registeredEvents: upcomingRegistered,
        completedEvents,
        learningHours,
        cancelledRegistrations,
        totalActive: upcomingRegistered + completedEvents,
        certificates: completedEvents,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/events/:id/registrations
 * Returns attendees list for an event (admin or authorized organizer only).
 * Supports searching registered students by name, email, or studentId.
 */
async function getEventRegistrations(req, res, next) {
  try {
    const event = req.event; // loaded and authorized by loadEventAndCheckAuth
    const { search, status = 'confirmed' } = req.query;

    const regFilter = { event: event._id };
    if (status === 'confirmed' || status === 'cancelled') {
      regFilter.status = status;
    }

    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      const matchingUsers = await User.find({
        $or: [{ name: rx }, { email: rx }, { studentId: rx }, { department: rx }],
      }).select('_id');

      regFilter.student = { $in: matchingUsers.map((u) => u._id) };
    }

    const [registrations, confirmedCount, cancelledCount, checkedInCount] = await Promise.all([
      Registration.find(regFilter)
        .populate('student', 'name email studentId department phone role')
        .sort({ registeredAt: -1 }),
      Registration.countDocuments({ event: event._id, status: 'confirmed' }),
      Registration.countDocuments({ event: event._id, status: 'cancelled' }),
      Registration.countDocuments({ event: event._id, status: 'confirmed', checkedIn: true }),
    ]);

    const eventMeta = computeEventMeta(event);

    return res.status(200).json({
      success: true,
      event: formatEventResponse(event, { user: req.user }),
      summary: {
        totalRegistrations: confirmedCount,
        confirmedCount,
        cancelledCount,
        checkedInCount,
        maxCapacity: eventMeta.maxCapacity,
        availableSeats: eventMeta.availableSeats,
        fillPercentage: eventMeta.fillPercentage,
        registrationStatus: eventMeta.registrationStatus,
        matchingCount: registrations.length,
      },
      data: registrations.map((r) => ({
        _id: r._id,
        status: r.status,
        registeredAt: r.registeredAt,
        cancelledAt: r.cancelledAt,
        checkedIn: r.checkedIn,
        notes: r.notes,
        student: r.student,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/events/:id/registrations/:regId/checkin
 * Toggle attendee check-in status (admin or authorized organizer).
 */
async function toggleCheckIn(req, res, next) {
  try {
    const { regId } = req.params;
    if (!isValidObjectId(regId)) {
      return next(new ApiError(400, `Invalid registration ID format: "${regId}".`));
    }

    const registration = await Registration.findOne({
      _id: regId,
      event: req.event._id,
    }).populate('student', 'name email studentId department');

    if (!registration) {
      return next(new ApiError(404, 'Registration not found for this event.'));
    }

    if (registration.status !== 'confirmed') {
      return next(new ApiError(400, 'Cannot check in a cancelled registration.'));
    }

    registration.checkedIn =
      typeof req.body.checkedIn === 'boolean' ? req.body.checkedIn : !registration.checkedIn;
    await registration.save();

    return res.status(200).json({
      success: true,
      message: registration.checkedIn ? 'Student marked as checked in.' : 'Check-in removed.',
      data: registration,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/registrations/:id
 * Allows students to cancel their own registrations when permitted (before event starts).
 * Admins can also cancel a registration if needed.
 */
async function cancelRegistration(req, res, next) {
  try {
    const regId = req.params.id;
    if (!isValidObjectId(regId)) {
      return next(new ApiError(400, `Invalid registration ID format: "${regId}".`, null, 'INVALID_ID'));
    }

    const registration = await Registration.findById(regId).populate('event');
    if (!registration) {
      return next(new ApiError(404, 'Registration not found.'));
    }

    const isOwner = getIdString(registration.student) === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return next(new ApiError(403, 'You can only cancel your own registrations.'));
    }

    if (registration.status === 'cancelled') {
      return next(new ApiError(400, 'This registration has already been cancelled.'));
    }

    if (registration.event && new Date(registration.event.date) <= new Date() && !isAdmin) {
      return next(
        new ApiError(400, 'Cancellation is no longer permitted because the event has already started or ended.')
      );
    }

    const cancelled = await Registration.findOneAndUpdate(
      { _id: regId, status: 'confirmed' },
      { status: 'cancelled', cancelledAt: new Date() },
      { new: true }
    );

    if (!cancelled) {
      return next(new ApiError(400, 'Registration could not be cancelled or is already cancelled.'));
    }

    if (registration.event) {
      await Event.findOneAndUpdate(
        { _id: registration.event._id, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } }
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully.',
      data: cancelled,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  registerForEvent,
  getMyRegistrations,
  getEventRegistrations,
  toggleCheckIn,
  cancelRegistration,
};

const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { computeEventMeta, formatEventResponse } = require('../utils/eventHelpers');

function buildAuthorizedEventFilter(user) {
  if (user.role === 'admin') {
    return {};
  }
  return {
    $or: [{ createdBy: user._id }, { authorizedOrganizers: user._id }],
  };
}

/**
 * GET /api/organizer/events
 * Returns ONLY events the current organizer is authorized to manage (or all events for admin),
 * enriched with registration counts, available seats, and registration status.
 */
async function getManagedEvents(req, res, next) {
  try {
    const filter = buildAuthorizedEventFilter(req.user);
    const { timing = 'all', status = 'all' } = req.query;
    const now = new Date();

    if (timing === 'upcoming') {
      filter.date = { $gt: now };
    } else if (timing === 'past') {
      filter.date = { $lte: now };
    }

    if (status === 'published' || status === 'cancelled') {
      filter.status = status;
    }

    const events = await Event.find(filter)
      .populate('createdBy', 'name email role')
      .populate('authorizedOrganizers', 'name email role department')
      .sort({ date: 1 });

    const eventIds = events.map((e) => e._id);
    const statsAgg = await Registration.aggregate([
      { $match: { event: { $in: eventIds } } },
      {
        $group: {
          _id: '$event',
          confirmedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
          },
          cancelledCount: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
          checkedInCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$status', 'confirmed'] }, { $eq: ['$checkedIn', true] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    const statsMap = new Map(statsAgg.map((item) => [item._id.toString(), item]));

    const enriched = events.map((event) => {
      const agg = statsMap.get(event._id.toString()) || {
        confirmedCount: 0,
        cancelledCount: 0,
        checkedInCount: 0,
      };
      return {
        ...formatEventResponse(event, { now, user: req.user }),
        confirmedCount: agg.confirmedCount,
        cancelledCount: agg.cancelledCount,
        checkedInCount: agg.checkedInCount,
      };
    });

    return res.status(200).json({
      success: true,
      data: enriched,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/organizer/dashboard
 * Summary metrics for the organizer's authorized events (or all events for admin).
 */
async function getOrganizerDashboard(req, res, next) {
  try {
    const filter = buildAuthorizedEventFilter(req.user);
    const now = new Date();
    const events = await Event.find(filter)
      .populate('authorizedOrganizers', 'name email')
      .sort({ date: 1 });

    let upcomingEvents = 0;
    let pastEvents = 0;
    let cancelledEvents = 0;
    let openEvents = 0;
    let fullEvents = 0;
    let totalRegistrations = 0;
    let totalCapacity = 0;
    let totalAvailableSeats = 0;

    const eventBreakdown = events.map((event) => {
      const meta = computeEventMeta(event, now);
      if (meta.isCancelled) {
        cancelledEvents += 1;
      } else if (meta.isUpcoming) {
        upcomingEvents += 1;
        if (meta.registrationStatus === 'open') openEvents += 1;
        if (meta.registrationStatus === 'full') fullEvents += 1;
      } else {
        pastEvents += 1;
      }

      if (!meta.isCancelled) {
        totalRegistrations += meta.registeredCount;
        totalCapacity += meta.maxCapacity;
        totalAvailableSeats += meta.availableSeats;
      }

      return formatEventResponse(event, { now, user: req.user });
    });

    const fillRate = totalCapacity > 0 ? Math.round((totalRegistrations / totalCapacity) * 100) : 0;

    const eventIds = events.map((e) => e._id);
    const recentRegistrations = await Registration.find({
      event: { $in: eventIds },
      status: 'confirmed',
    })
      .populate('student', 'name email department studentId')
      .populate('event', 'title date venue category')
      .sort({ registeredAt: -1 })
      .limit(8);

    return res.status(200).json({
      success: true,
      stats: {
        totalEvents: events.length,
        upcomingEvents,
        pastEvents,
        cancelledEvents,
        openEvents,
        fullEvents,
        totalRegistrations,
        totalCapacity,
        totalAvailableSeats,
        fillRate,
      },
      events: eventBreakdown,
      recentRegistrations,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getManagedEvents,
  getOrganizerDashboard,
};

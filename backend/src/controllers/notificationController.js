const Event = require('../models/Event');
const Registration = require('../models/Registration');

/**
 * GET /api/notifications
 * Builds dynamic, contextual notifications for the authenticated user.
 */
async function getNotifications(req, res, next) {
  try {
    const now = new Date();
    const soon = new Date(now.getTime() + 72 * 60 * 60 * 1000);
    const notifications = [];

    if (req.user.role === 'student') {
      const myRegs = await Registration.find({ student: req.user._id })
        .populate('event', 'title date venue status registrationDeadline')
        .sort({ updatedAt: -1 })
        .limit(10);

      for (const reg of myRegs) {
        if (!reg.event) continue;
        if (reg.event.status === 'cancelled' && reg.status === 'confirmed') {
          notifications.push({
            id: `cancel-${reg._id}`,
            type: 'warning',
            title: 'Event Cancelled',
            message: `"${reg.event.title}" has been cancelled by the organizer.`,
            eventId: reg.event._id,
            createdAt: reg.updatedAt,
          });
        } else if (reg.status === 'confirmed' && new Date(reg.event.date) > now && new Date(reg.event.date) <= soon) {
          notifications.push({
            id: `soon-${reg._id}`,
            type: 'reminder',
            title: 'Upcoming Event Reminder',
            message: `"${reg.event.title}" is happening soon at ${reg.event.venue}.`,
            eventId: reg.event._id,
            createdAt: reg.registeredAt,
          });
        } else if (reg.status === 'confirmed') {
          notifications.push({
            id: `reg-${reg._id}`,
            type: 'success',
            title: 'Registration Confirmed',
            message: `Your seat is confirmed for "${reg.event.title}".`,
            eventId: reg.event._id,
            createdAt: reg.registeredAt,
          });
        }
      }

      const closingSoonEvents = await Event.find({
        status: 'published',
        registrationDeadline: { $gt: now, $lte: soon },
        date: { $gt: now },
      })
        .select('title registrationDeadline venue')
        .sort({ registrationDeadline: 1 })
        .limit(5);

      for (const ev of closingSoonEvents) {
        notifications.push({
          id: `deadline-${ev._id}`,
          type: 'info',
          title: 'Registration Closing Soon',
          message: `Hurry! Registration for "${ev.title}" closes soon.`,
          eventId: ev._id,
          createdAt: ev.registrationDeadline,
        });
      }
    } else {
      const filter =
        req.user.role === 'admin'
          ? {}
          : { $or: [{ createdBy: req.user._id }, { authorizedOrganizers: req.user._id }] };

      const managedEvents = await Event.find(filter).select('title maxCapacity registeredCount date status');
      const eventIds = managedEvents.map((e) => e._id);

      for (const ev of managedEvents) {
        if (ev.status === 'published' && ev.registeredCount >= ev.maxCapacity && new Date(ev.date) > now) {
          notifications.push({
            id: `full-${ev._id}`,
            type: 'warning',
            title: 'Event Reached Capacity',
            message: `"${ev.title}" is now full (${ev.registeredCount}/${ev.maxCapacity} seats).`,
            eventId: ev._id,
            createdAt: now,
          });
        }
      }

      const recentRegs = await Registration.find({
        event: { $in: eventIds },
        status: 'confirmed',
      })
        .populate('student', 'name')
        .populate('event', 'title')
        .sort({ registeredAt: -1 })
        .limit(8);

      for (const reg of recentRegs) {
        if (!reg.event || !reg.student) continue;
        notifications.push({
          id: `org-reg-${reg._id}`,
          type: 'success',
          title: 'New Registration',
          message: `${reg.student.name} registered for "${reg.event.title}".`,
          eventId: reg.event._id,
          createdAt: reg.registeredAt,
        });
      }
    }

    notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.status(200).json({
      success: true,
      data: notifications.slice(0, 15),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getNotifications };

const Event = require('../models/Event');
const Registration = require('../models/Registration');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const {
  isValidObjectId,
  formatEventResponse,
  escapeRegex,
  getIdString,
} = require('../utils/eventHelpers');

async function buildUserRegistrationMap(user, eventIds) {
  const map = new Map();
  if (!user || !eventIds.length) return map;

  const regs = await Registration.find({
    student: user._id,
    event: { $in: eventIds },
    status: 'confirmed',
  }).select('_id event status');

  for (const reg of regs) {
    map.set(getIdString(reg.event), reg);
  }
  return map;
}

/**
 * POST /api/events
 * Create an event (admin or organizer).
 */
async function createEvent(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      tags,
      level,
      venue,
      date,
      endTime,
      registrationDeadline,
      maxCapacity,
      learningHours,
      featured,
      organizerName,
      authorizedOrganizers,
    } = req.body;

    const eventDate = new Date(date);
    const deadlineDate = new Date(registrationDeadline);
    const now = new Date();

    if (Number.isNaN(eventDate.getTime())) {
      return next(new ApiError(400, 'Please provide a valid event date and time.'));
    }
    if (Number.isNaN(deadlineDate.getTime())) {
      return next(new ApiError(400, 'Please provide a valid registration deadline.'));
    }
    if (eventDate <= now) {
      return next(new ApiError(400, 'Event date must be in the future.'));
    }
    if (deadlineDate <= now) {
      return next(new ApiError(400, 'Registration deadline must be in the future.'));
    }
    if (deadlineDate > eventDate) {
      return next(new ApiError(400, 'Registration deadline cannot be after the event date.'));
    }

    const capacityNum = Number(maxCapacity);
    if (!Number.isInteger(capacityNum) || capacityNum < 1) {
      return next(new ApiError(400, 'Maximum capacity must be a positive whole number.'));
    }

    // Build authorized organizers list securely
    const authOrgIds = new Set([req.user._id.toString()]);
    if (req.user.role === 'admin' && Array.isArray(authorizedOrganizers) && authorizedOrganizers.length > 0) {
      const invalidId = authorizedOrganizers.find((id) => !isValidObjectId(id));
      if (invalidId) {
        return next(new ApiError(400, `Invalid organizer user ID: "${invalidId}".`));
      }
      const validUsers = await User.find({
        _id: { $in: authorizedOrganizers },
        role: { $in: ['organizer', 'admin'] },
      }).select('_id');

      if (validUsers.length !== new Set(authorizedOrganizers).size) {
        return next(
          new ApiError(400, 'One or more authorized organizer IDs do not belong to an organizer or admin account.')
        );
      }
      for (const u of validUsers) authOrgIds.add(u._id.toString());
    }

    const normalizedTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
      : typeof tags === 'string'
        ? tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8)
        : [];

    const event = await Event.create({
      title: String(title).trim(),
      description: String(description).trim(),
      category: category ? String(category).trim() : 'Technology',
      tags: normalizedTags,
      level: level || 'All Levels',
      venue: String(venue).trim(),
      date: eventDate,
      endTime: endTime ? String(endTime).trim() : '',
      registrationDeadline: deadlineDate,
      maxCapacity: capacityNum,
      learningHours: learningHours !== undefined ? Number(learningHours) : 2,
      featured: req.user.role === 'admin' ? Boolean(featured) : false,
      organizerName: organizerName ? String(organizerName).trim() : req.user.name,
      createdBy: req.user._id,
      authorizedOrganizers: Array.from(authOrgIds),
      status: 'published',
      registeredCount: 0,
    });

    await event.populate([
      { path: 'createdBy', select: 'name email role' },
      { path: 'authorizedOrganizers', select: 'name email role department' },
    ]);

    return res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      data: formatEventResponse(event, { user: req.user }),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/events
 * List and search events by title, category, date, timing (upcoming/past), and status.
 */
async function listEvents(req, res, next) {
  try {
    const {
      search,
      q,
      title,
      category,
      date,
      timing = 'all',
      status = 'all',
      featured,
      sort,
      page = 1,
      limit = 20,
    } = req.query;

    const now = new Date();
    const filter = {};
    const andConditions = [];

    const searchText = (search || q || '').trim();
    if (searchText) {
      const rx = new RegExp(escapeRegex(searchText), 'i');
      andConditions.push({
        $or: [
          { title: rx },
          { description: rx },
          { category: rx },
          { venue: rx },
          { tags: rx },
          { organizerName: rx },
        ],
      });
    }

    if (title && title.trim()) {
      andConditions.push({ title: new RegExp(escapeRegex(title.trim()), 'i') });
    }

    if (category && category.trim() && category.trim().toLowerCase() !== 'all') {
      andConditions.push({ category: new RegExp(`^${escapeRegex(category.trim())}$`, 'i') });
    }

    if (date && date.trim()) {
      const parsed = new Date(`${date.trim()}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime())) {
        return next(new ApiError(400, 'Invalid date filter format. Use YYYY-MM-DD.'));
      }
      const nextDay = new Date(parsed);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);
      andConditions.push({ date: { $gte: parsed, $lt: nextDay } });
    }

    if (timing === 'upcoming') {
      andConditions.push({ date: { $gt: now } });
    } else if (timing === 'past') {
      andConditions.push({ date: { $lte: now } });
    }

    if (status === 'published' || status === 'cancelled') {
      andConditions.push({ status });
    } else if (status === 'open') {
      andConditions.push({
        status: 'published',
        date: { $gt: now },
        registrationDeadline: { $gt: now },
        $expr: { $lt: ['$registeredCount', '$maxCapacity'] },
      });
    } else if (status === 'full') {
      andConditions.push({
        status: 'published',
        $expr: { $gte: ['$registeredCount', '$maxCapacity'] },
      });
    }

    if (featured === 'true') {
      andConditions.push({ featured: true });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    let sortObj = { date: 1 };
    if (sort === 'date_desc' || (timing === 'past' && !sort)) {
      sortObj = { date: -1 };
    } else if (sort === 'popular') {
      sortObj = { registeredCount: -1, date: 1 };
    } else if (sort === 'newest') {
      sortObj = { createdAt: -1 };
    }

    const [events, total, upcomingCount, pastCount, categories] = await Promise.all([
      Event.find(filter)
        .populate('createdBy', 'name email role')
        .populate('authorizedOrganizers', 'name email role department')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum),
      Event.countDocuments(filter),
      Event.countDocuments({ date: { $gt: now }, status: 'published' }),
      Event.countDocuments({ date: { $lte: now } }),
      Event.distinct('category'),
    ]);

    const regMap = await buildUserRegistrationMap(
      req.user,
      events.map((e) => e._id)
    );

    const formatted = events.map((event) =>
      formatEventResponse(event, { now, user: req.user, userRegistrationMap: regMap })
    );

    return res.status(200).json({
      success: true,
      data: formatted,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
      summary: {
        upcomingCount,
        pastCount,
        categories: categories.filter(Boolean).sort(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/events/:id
 * Retrieve single event details with seat tracking and user registration status.
 */
async function getEventById(req, res, next) {
  try {
    const eventId = req.params.id;
    if (!isValidObjectId(eventId)) {
      return next(new ApiError(400, `Invalid event ID format: "${eventId}".`));
    }

    const event = await Event.findById(eventId)
      .populate('createdBy', 'name email role')
      .populate('authorizedOrganizers', 'name email role department');

    if (!event) {
      return next(new ApiError(404, 'Event not found.'));
    }

    let isRegistered = false;
    let myRegistrationId = null;
    if (req.user) {
      const reg = await Registration.findOne({
        event: event._id,
        student: req.user._id,
        status: 'confirmed',
      }).select('_id');
      if (reg) {
        isRegistered = true;
        myRegistrationId = reg._id.toString();
      }
    }

    return res.status(200).json({
      success: true,
      data: formatEventResponse(event, {
        user: req.user,
        isRegistered,
        myRegistrationId,
      }),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/events/:id
 * Update an event (admin or authorized organizer only via loadEventAndCheckAuth).
 */
async function updateEvent(req, res, next) {
  try {
    const event = req.event;
    const {
      title,
      description,
      category,
      tags,
      level,
      venue,
      date,
      endTime,
      registrationDeadline,
      maxCapacity,
      learningHours,
      featured,
      status,
      cancellationReason,
      organizerName,
      authorizedOrganizers,
    } = req.body;

    if (title !== undefined) event.title = String(title).trim();
    if (description !== undefined) event.description = String(description).trim();
    if (category !== undefined) event.category = String(category).trim();
    if (level !== undefined) event.level = level;
    if (venue !== undefined) event.venue = String(venue).trim();
    if (endTime !== undefined) event.endTime = String(endTime).trim();
    if (learningHours !== undefined) event.learningHours = Number(learningHours);
    if (organizerName !== undefined) event.organizerName = String(organizerName).trim();
    if (cancellationReason !== undefined) event.cancellationReason = String(cancellationReason).trim();

    if (tags !== undefined) {
      event.tags = Array.isArray(tags)
        ? tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
        : typeof tags === 'string'
          ? tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8)
          : [];
    }

    if (date !== undefined) {
      const parsedDate = new Date(date);
      if (Number.isNaN(parsedDate.getTime())) {
        return next(new ApiError(400, 'Please provide a valid event date.'));
      }
      event.date = parsedDate;
    }

    if (registrationDeadline !== undefined) {
      const parsedDeadline = new Date(registrationDeadline);
      if (Number.isNaN(parsedDeadline.getTime())) {
        return next(new ApiError(400, 'Please provide a valid registration deadline.'));
      }
      event.registrationDeadline = parsedDeadline;
    }

    if (new Date(event.registrationDeadline) > new Date(event.date)) {
      return next(new ApiError(400, 'Registration deadline cannot be after the event date.'));
    }

    if (maxCapacity !== undefined) {
      const capacityNum = Number(maxCapacity);
      if (!Number.isInteger(capacityNum) || capacityNum < 1) {
        return next(new ApiError(400, 'Maximum capacity must be a positive whole number.'));
      }
      if (capacityNum < event.registeredCount) {
        return next(
          new ApiError(
            400,
            `Maximum capacity (${capacityNum}) cannot be less than the current number of registered students (${event.registeredCount}).`
          )
        );
      }
      event.maxCapacity = capacityNum;
    }

    if (status !== undefined) {
      if (!['published', 'cancelled'].includes(status)) {
        return next(new ApiError(400, 'Status must be either "published" or "cancelled".'));
      }
      event.status = status;
    }

    if (req.user.role === 'admin') {
      if (featured !== undefined) event.featured = Boolean(featured);

      if (authorizedOrganizers !== undefined) {
        if (!Array.isArray(authorizedOrganizers)) {
          return next(new ApiError(400, 'authorizedOrganizers must be an array of user IDs.'));
        }
        const invalidId = authorizedOrganizers.find((id) => !isValidObjectId(id));
        if (invalidId) {
          return next(new ApiError(400, `Invalid organizer user ID: "${invalidId}".`));
        }
        const validUsers = await User.find({
          _id: { $in: authorizedOrganizers },
          role: { $in: ['organizer', 'admin'] },
        }).select('_id');

        if (validUsers.length !== new Set(authorizedOrganizers).size) {
          return next(
            new ApiError(400, 'All authorized organizers must be valid organizer or admin accounts.')
          );
        }
        event.authorizedOrganizers = validUsers.map((u) => u._id);
      }
    }

    await event.save();
    await event.populate([
      { path: 'createdBy', select: 'name email role' },
      { path: 'authorizedOrganizers', select: 'name email role department' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'Event updated successfully.',
      data: formatEventResponse(event, { user: req.user }),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/events/:id/cancel
 * Cancel an event (admin or authorized organizer).
 */
async function cancelEvent(req, res, next) {
  try {
    const event = req.event;
    if (event.status === 'cancelled') {
      return next(new ApiError(400, 'This event is already cancelled.'));
    }

    event.status = 'cancelled';
    if (req.body.reason) {
      event.cancellationReason = String(req.body.reason).trim();
    }
    await event.save();
    await event.populate([
      { path: 'createdBy', select: 'name email role' },
      { path: 'authorizedOrganizers', select: 'name email role department' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'Event cancelled successfully.',
      data: formatEventResponse(event, { user: req.user }),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/events/:id/organizers
 * Admin-only endpoint to assign or revoke authorized organizers for an event.
 */
async function updateAuthorizedOrganizers(req, res, next) {
  try {
    const eventId = req.params.id;
    if (!isValidObjectId(eventId)) {
      return next(new ApiError(400, `Invalid event ID format: "${eventId}".`));
    }

    const { authorizedOrganizers } = req.body;
    if (!Array.isArray(authorizedOrganizers)) {
      return next(new ApiError(400, 'authorizedOrganizers must be an array of user IDs.'));
    }

    const invalidId = authorizedOrganizers.find((id) => !isValidObjectId(id));
    if (invalidId) {
      return next(new ApiError(400, `Invalid organizer user ID: "${invalidId}".`));
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return next(new ApiError(404, 'Event not found.'));
    }

    const uniqueIds = [...new Set(authorizedOrganizers)];
    const validUsers = await User.find({
      _id: { $in: uniqueIds },
      role: { $in: ['organizer', 'admin'] },
    }).select('_id');

    if (validUsers.length !== uniqueIds.length) {
      return next(
        new ApiError(400, 'All assigned IDs must correspond to existing users with role organizer or admin.')
      );
    }

    event.authorizedOrganizers = validUsers.map((u) => u._id);
    await event.save();
    await event.populate([
      { path: 'createdBy', select: 'name email role' },
      { path: 'authorizedOrganizers', select: 'name email role department' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'Authorized organizers updated successfully.',
      data: formatEventResponse(event, { user: req.user }),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/events/:id
 * Delete an event and associated registrations (admin or authorized organizer).
 */
async function deleteEvent(req, res, next) {
  try {
    const event = req.event;
    await Registration.deleteMany({ event: event._id });
    await Event.findByIdAndDelete(event._id);

    return res.status(200).json({
      success: true,
      message: 'Event and associated registrations deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createEvent,
  listEvents,
  getEventById,
  updateEvent,
  cancelEvent,
  updateAuthorizedOrganizers,
  deleteEvent,
};

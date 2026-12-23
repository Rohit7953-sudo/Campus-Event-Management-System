const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/apiError');
const { isValidObjectId, escapeRegex } = require('../utils/eventHelpers');

async function createOrganizer(req, res, next) {
  try {
    const { name, email, password, department, phone, bio } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new ApiError(409, 'An account with this email address already exists.', null, 'DUPLICATE_EMAIL'));
    }

    const organizer = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'organizer',
      department: department ? String(department).trim() : '',
      phone: phone ? String(phone).trim() : '',
      bio: bio ? String(bio).trim() : '',
    });

    return res.status(201).json({
      success: true,
      message: `Organizer account created for ${organizer.name}.`,
      data: organizer,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/admin/users
 * Lists users with optional search and role filter (admin only).
 */
async function listUsers(req, res, next) {
  try {
    const { search, role } = req.query;
    const filter = {};

    if (role && ['student', 'organizer', 'admin'].includes(role)) {
      filter.role = role;
    }

    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { studentId: rx }, { department: rx }];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/admin/users/:id/role
 * Updates a user's role (student, organizer, admin). Admin only.
 */
async function updateUserRole(req, res, next) {
  try {
    const userId = req.params.id;
    const { role } = req.body;

    if (!isValidObjectId(userId)) {
      return next(new ApiError(400, `Invalid user ID format: "${userId}".`));
    }

    if (!['student', 'organizer', 'admin'].includes(role)) {
      return next(new ApiError(400, 'Role must be one of: student, organizer, admin.'));
    }

    if (userId === req.user._id.toString() && role !== 'admin') {
      return next(new ApiError(400, 'You cannot remove your own admin role.'));
    }

    const user = await User.findByIdAndUpdate(userId, { role }, { new: true, runValidators: true }).select('-password');
    if (!user) {
      return next(new ApiError(404, 'User not found.'));
    }

    return res.status(200).json({
      success: true,
      message: `Updated ${user.name}'s role to ${role}.`,
      data: user,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/admin/dashboard
 * Platform-wide overview statistics (admin only).
 */
async function getAdminDashboard(_req, res, next) {
  try {
    const now = new Date();
    const [
      totalUsers,
      studentsCount,
      organizersCount,
      adminsCount,
      totalEvents,
      upcomingEvents,
      cancelledEvents,
      totalActiveRegistrations,
      capacityAgg,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'organizer' }),
      User.countDocuments({ role: 'admin' }),
      Event.countDocuments(),
      Event.countDocuments({ date: { $gt: now }, status: 'published' }),
      Event.countDocuments({ status: 'cancelled' }),
      Registration.countDocuments({ status: 'confirmed' }),
      Event.aggregate([
        { $match: { status: 'published' } },
        {
          $group: {
            _id: null,
            totalCapacity: { $sum: '$maxCapacity' },
            totalRegistered: { $sum: '$registeredCount' },
          },
        },
      ]),
    ]);

    const totalCapacity = capacityAgg[0]?.totalCapacity || 0;
    const totalRegistered = capacityAgg[0]?.totalRegistered || 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        studentsCount,
        organizersCount,
        adminsCount,
        totalEvents,
        upcomingEvents,
        cancelledEvents,
        totalActiveRegistrations,
        totalCapacity,
        totalAvailableSeats: Math.max(0, totalCapacity - totalRegistered),
        fillRate: totalCapacity > 0 ? Math.round((totalRegistered / totalCapacity) * 100) : 0,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createOrganizer,
  listUsers,
  updateUserRole,
  getAdminDashboard,
};

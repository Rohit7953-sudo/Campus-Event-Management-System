const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { signToken } = require('../utils/token');

/**
 * POST /api/auth/register
 * Public registration always creates a "student" account to prevent privilege escalation.
 */
async function register(req, res, next) {
  try {
    const { name, email, password, department, studentId, phone } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return next(new ApiError(409, 'An account with this email address already exists.', null, 'DUPLICATE_EMAIL'));
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'student',
      department: department ? String(department).trim() : '',
      studentId: studentId ? String(studentId).trim() : '',
      phone: phone ? String(phone).trim() : '',
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Student account registered successfully.',
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticates student, organizer, or admin with bcrypt and returns JWT.
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
}

/**
 * PUT /api/auth/me
 * Updates allowed profile fields for the authenticated user (role cannot be changed here).
 */
async function updateMe(req, res, next) {
  try {
    const allowedFields = ['name', 'department', 'studentId', 'phone', 'bio'];
    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field) && req.body[field] !== undefined) {
        updates[field] = String(req.body[field]).trim();
      }
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, getMe, updateMe };

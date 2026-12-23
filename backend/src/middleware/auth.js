const Event = require('../models/Event');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { verifyToken } = require('../utils/token');
const { isValidObjectId, isAuthorizedForEvent } = require('../utils/eventHelpers');

async function extractUserFromHeader(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const decoded = verifyToken(token);
  const user = await User.findById(decoded.sub).select('-password');
  return user || null;
}

/**
 * Requires a valid JWT token and attaches the user to req.user.
 */
async function protect(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new ApiError(401, 'Authentication required. Please log in with a valid token.'));
    }

    const user = await extractUserFromHeader(req);
    if (!user) {
      return next(new ApiError(401, 'The account associated with this token no longer exists.'));
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Your session has expired. Please log in again.'));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new ApiError(401, 'Invalid authentication token. Please log in again.'));
    }
    return next(err);
  }
}

/**
 * Attaches req.user if a valid Bearer token is provided; continues anonymously otherwise.
 */
async function optionalAuth(req, _res, next) {
  try {
    const user = await extractUserFromHeader(req);
    if (user) req.user = user;
  } catch (_err) {
    // Ignore invalid optional tokens on public endpoints
  }
  next();
}

/**
 * Restricts route access to one or more specified roles.
 */
function restrictTo(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. This action requires one of the following roles: ${roles.join(', ')}.`
        )
      );
    }
    return next();
  };
}

/**
 * Loads an event by :id param, validates ObjectId, and ensures the current user
 * is either an admin or an organizer explicitly authorized to manage this event.
 */
async function loadEventAndCheckAuth(req, _res, next) {
  try {
    const eventId = req.params.id;
    if (!isValidObjectId(eventId)) {
      return next(new ApiError(400, `Invalid event ID format: "${eventId}".`));
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return next(new ApiError(404, 'Event not found.'));
    }

    if (!isAuthorizedForEvent(req.user, event)) {
      return next(
        new ApiError(
          403,
          'Forbidden. Organizers can only manage or view attendees for events they are authorized to manage.'
        )
      );
    }

    req.event = event;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  protect,
  optionalAuth,
  restrictTo,
  loadEventAndCheckAuth,
};

const express = require('express');
const { body } = require('express-validator');
const {
  createEvent,
  listEvents,
  getEventById,
  updateEvent,
  cancelEvent,
  updateAuthorizedOrganizers,
  deleteEvent,
} = require('../controllers/eventController');
const {
  registerForEvent,
  getEventRegistrations,
  toggleCheckIn,
} = require('../controllers/registrationController');
const {
  protect,
  optionalAuth,
  restrictTo,
  loadEventAndCheckAuth,
} = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

const createEventRules = [
  body('title').trim().isLength({ min: 3, max: 150 }).withMessage('Title must be between 3 and 150 characters.'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be between 10 and 3000 characters.'),
  body('venue').trim().isLength({ min: 2, max: 200 }).withMessage('Venue must be between 2 and 200 characters.'),
  body('date').isISO8601().withMessage('Event date must be a valid ISO date.'),
  body('registrationDeadline').isISO8601().withMessage('Registration deadline must be a valid ISO date.'),
  body('maxCapacity')
    .isInt({ min: 1, max: 100000 })
    .withMessage('Maximum capacity must be a whole number of at least 1.'),
  body('category').optional().trim().isLength({ min: 2, max: 60 }),
  body('level').optional().isIn(['All Levels', 'Beginner', 'Intermediate', 'Advanced']),
  body('learningHours').optional().isFloat({ min: 0, max: 200 }),
  body('endTime').optional().trim().isLength({ max: 40 }),
  body('organizerName').optional().trim().isLength({ max: 120 }),
];

const updateEventRules = [
  body('title').optional().trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3 to 150 characters.'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be 10 to 3000 characters.'),
  body('venue').optional().trim().isLength({ min: 2, max: 200 }),
  body('date').optional().isISO8601().withMessage('Event date must be a valid ISO date.'),
  body('registrationDeadline').optional().isISO8601().withMessage('Registration deadline must be a valid ISO date.'),
  body('maxCapacity')
    .optional()
    .isInt({ min: 1, max: 100000 })
    .withMessage('Maximum capacity must be a whole number of at least 1.'),
  body('category').optional().trim().isLength({ min: 2, max: 60 }),
  body('level').optional().isIn(['All Levels', 'Beginner', 'Intermediate', 'Advanced']),
  body('learningHours').optional().isFloat({ min: 0, max: 200 }),
  body('status').optional().isIn(['published', 'cancelled']),
];

// Public (auth-aware) listing & details
router.get('/', optionalAuth, listEvents);
router.get('/:id', optionalAuth, getEventById);

// Create event (admin & organizer)
router.post('/', protect, restrictTo('admin', 'organizer'), createEventRules, handleValidation, createEvent);

// Update, cancel, delete event (admin or explicitly authorized organizer)
router.put(
  '/:id',
  protect,
  restrictTo('admin', 'organizer'),
  loadEventAndCheckAuth,
  updateEventRules,
  handleValidation,
  updateEvent
);
router.patch('/:id/cancel', protect, restrictTo('admin', 'organizer'), loadEventAndCheckAuth, cancelEvent);
router.delete('/:id', protect, restrictTo('admin', 'organizer'), loadEventAndCheckAuth, deleteEvent);

// Assign authorized organizers (admin only)
router.patch('/:id/organizers', protect, restrictTo('admin'), updateAuthorizedOrganizers);

// Student event registration
router.post('/:id/register', protect, restrictTo('student'), registerForEvent);

// Organizer/Admin attendee list & check-in (authorized only)
router.get(
  '/:id/registrations',
  protect,
  restrictTo('admin', 'organizer'),
  loadEventAndCheckAuth,
  getEventRegistrations
);
router.patch(
  '/:id/registrations/:regId/checkin',
  protect,
  restrictTo('admin', 'organizer'),
  loadEventAndCheckAuth,
  toggleCheckIn
);

module.exports = router;

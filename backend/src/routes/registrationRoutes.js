const express = require('express');
const { getMyRegistrations, cancelRegistration } = require('../controllers/registrationController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

// Students view only their own registrations
router.get('/my', protect, restrictTo('student'), getMyRegistrations);

// Cancel a registration (student owner or admin)
router.delete('/:id', protect, restrictTo('student', 'admin'), cancelRegistration);

module.exports = router;

const express = require('express');
const { getManagedEvents, getOrganizerDashboard } = require('../controllers/organizerController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

router.use(protect, restrictTo('organizer', 'admin'));

router.get('/events', getManagedEvents);
router.get('/dashboard', getOrganizerDashboard);

module.exports = router;

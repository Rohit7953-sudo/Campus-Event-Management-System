const express = require('express');
const { body } = require('express-validator');
const { createOrganizer, listUsers, updateUserRole, getAdminDashboard } = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.use(protect, restrictTo('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', listUsers);
router.post(
  '/users/organizers',
  [
    body('name').trim().isLength({ min: 2, max: 100 }),
    body('email').trim().isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long.'),
    body('department').optional().trim().isLength({ max: 100 }),
    body('phone').optional().trim().isLength({ max: 25 }),
    body('bio').optional().trim().isLength({ max: 400 }),
  ],
  handleValidation,
  createOrganizer
);
router.patch(
  '/users/:id/role',
  [body('role').isIn(['student', 'organizer', 'admin']).withMessage('Role must be student, organizer, or admin.')],
  handleValidation,
  updateUserRole
);

module.exports = router;

const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe, updateMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),
    body('email').trim().isEmail().withMessage('Please provide a valid email address.').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long.'),
    body('department').optional().trim().isLength({ max: 100 }),
    body('studentId').optional().trim().isLength({ max: 40 }),
    body('phone').optional().trim().isLength({ max: 25 }),
  ],
  handleValidation,
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please provide a valid email address.').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  login
);

router.get('/me', protect, getMe);

router.put(
  '/me',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2 to 100 characters.'),
    body('department').optional().trim().isLength({ max: 100 }),
    body('studentId').optional().trim().isLength({ max: 40 }),
    body('phone').optional().trim().isLength({ max: 25 }),
    body('bio').optional().trim().isLength({ max: 400 }),
  ],
  handleValidation,
  updateMe
);

module.exports = router;

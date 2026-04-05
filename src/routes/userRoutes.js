// src/routes/userRoutes.js
const express = require('express');
const { body, param, query } = require('express-validator');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

// All user routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/users
 * @desc    Get all users with optional filters and pagination
 * @access  Admin only
 */
router.get(
  '/',
  authorize('admin'),
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.'),
    query('role').optional().isIn(['admin', 'analyst', 'viewer']).withMessage('Invalid role filter.'),
    query('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status filter.'),
  ],
  validate,
  userController.getAllUsers
);

/**
 * @route   GET /api/users/:id
 * @desc    Get a specific user by ID
 * @access  Admin only
 */
router.get(
  '/:id',
  authorize('admin'),
  [param('id').isUUID().withMessage('Invalid user ID.')],
  validate,
  userController.getUserById
);

/**
 * @route   PATCH /api/users/:id
 * @desc    Update a user's name, role, or status
 * @access  Admin only
 */
router.patch(
  '/:id',
  authorize('admin'),
  [
    param('id').isUUID().withMessage('Invalid user ID.'),
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.'),
    body('role')
      .optional()
      .isIn(['admin', 'analyst', 'viewer'])
      .withMessage('Role must be one of: admin, analyst, viewer.'),
    body('status')
      .optional()
      .isIn(['active', 'inactive'])
      .withMessage('Status must be active or inactive.'),
  ],
  validate,
  userController.updateUser
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete a user
 * @access  Admin only
 */
router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isUUID().withMessage('Invalid user ID.')],
  validate,
  userController.deleteUser
);

module.exports = router;

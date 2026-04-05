// src/routes/recordRoutes.js
const express = require('express');
const { body, param, query } = require('express-validator');
const router = express.Router();
const recordController = require('../controllers/recordController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);

/**
 * @route   GET /api/records
 * @desc    Get all financial records with filters and pagination
 *          - Admin: sees all records
 *          - Analyst/Viewer: sees only their own records
 * @access  All authenticated users
 */
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    query('category').optional().trim(),
    query('startDate').optional().isDate().withMessage('startDate must be a valid date (YYYY-MM-DD).'),
    query('endDate').optional().isDate().withMessage('endDate must be a valid date (YYYY-MM-DD).'),
    query('search').optional().trim(),
  ],
  validate,
  recordController.getRecords
);

/**
 * @route   GET /api/records/:id
 * @desc    Get a single record by ID
 * @access  All authenticated users (own records only for non-admins)
 */
router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid record ID.')],
  validate,
  recordController.getRecordById
);

/**
 * @route   POST /api/records
 * @desc    Create a new financial record
 * @access  Admin and Analyst only
 */
router.post(
  '/',
  authorize('admin', 'analyst'),
  [
    body('amount')
      .isFloat({ gt: 0 })
      .withMessage('Amount must be a positive number.'),
    body('type')
      .isIn(['income', 'expense'])
      .withMessage('Type must be income or expense.'),
    body('category')
      .trim()
      .notEmpty()
      .withMessage('Category is required.'),
    body('date')
      .isDate()
      .withMessage('Date must be a valid date in YYYY-MM-DD format.'),
    body('notes')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters.'),
  ],
  validate,
  recordController.createRecord
);

/**
 * @route   PATCH /api/records/:id
 * @desc    Update a financial record
 * @access  Admin and Analyst only (own records for analysts)
 */
router.patch(
  '/:id',
  authorize('admin', 'analyst'),
  [
    param('id').isUUID().withMessage('Invalid record ID.'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be a positive number.'),
    body('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    body('category').optional().trim().notEmpty().withMessage('Category cannot be empty.'),
    body('date').optional().isDate().withMessage('Date must be a valid date in YYYY-MM-DD format.'),
    body('notes').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  recordController.updateRecord
);

/**
 * @route   DELETE /api/records/:id
 * @desc    Soft-delete a financial record
 * @access  Admin and Analyst only (own records for analysts)
 */
router.delete(
  '/:id',
  authorize('admin', 'analyst'),
  [param('id').isUUID().withMessage('Invalid record ID.')],
  validate,
  recordController.deleteRecord
);

module.exports = router;

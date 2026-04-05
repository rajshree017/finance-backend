// src/routes/dashboardRoutes.js
const express = require('express');
const { query } = require('express-validator');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);
// Viewers can only see summary; analysts and admins get full dashboard
// We handle granular access per route below

/**
 * @route   GET /api/dashboard/summary
 * @desc    High-level totals: income, expenses, net balance
 * @access  All authenticated users
 */
router.get(
  '/summary',
  [
    query('startDate').optional().isDate().withMessage('startDate must be YYYY-MM-DD.'),
    query('endDate').optional().isDate().withMessage('endDate must be YYYY-MM-DD.'),
  ],
  validate,
  dashboardController.getSummary
);

/**
 * @route   GET /api/dashboard/categories
 * @desc    Totals grouped by category and type
 * @access  Analyst and Admin only
 */
router.get(
  '/categories',
  authorize('admin', 'analyst'),
  [
    query('startDate').optional().isDate(),
    query('endDate').optional().isDate(),
    query('type').optional().isIn(['income', 'expense']),
  ],
  validate,
  dashboardController.getCategoryBreakdown
);

/**
 * @route   GET /api/dashboard/trends/monthly
 * @desc    Monthly income vs expenses for the past N months
 * @access  Analyst and Admin only
 */
router.get(
  '/trends/monthly',
  authorize('admin', 'analyst'),
  [
    query('months')
      .optional()
      .isInt({ min: 1, max: 24 })
      .withMessage('Months must be between 1 and 24.'),
  ],
  validate,
  dashboardController.getMonthlyTrends
);

/**
 * @route   GET /api/dashboard/trends/weekly
 * @desc    Weekly income vs expenses for the past 8 weeks
 * @access  Analyst and Admin only
 */
router.get(
  '/trends/weekly',
  authorize('admin', 'analyst'),
  dashboardController.getWeeklyTrends
);

/**
 * @route   GET /api/dashboard/activity
 * @desc    Most recent financial records
 * @access  All authenticated users
 */
router.get(
  '/activity',
  [
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Limit must be between 1 and 50.'),
  ],
  validate,
  dashboardController.getRecentActivity
);

module.exports = router;

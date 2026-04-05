// src/controllers/dashboardController.js
const dashboardService = require('../services/dashboardService');
const { successResponse } = require('../utils/response');

async function getSummary(req, res, next) {
  try {
    const data = await dashboardService.getSummary(req.user, req.query);
    return successResponse(res, data, 'Summary fetched.');
  } catch (err) { next(err); }
}

async function getCategoryBreakdown(req, res, next) {
  try {
    const data = await dashboardService.getCategoryBreakdown(req.user, req.query);
    return successResponse(res, data, 'Category breakdown fetched.');
  } catch (err) { next(err); }
}

async function getMonthlyTrends(req, res, next) {
  try {
    const { months = 6 } = req.query;
    const data = await dashboardService.getMonthlyTrends(req.user, { months: +months });
    return successResponse(res, data, 'Monthly trends fetched.');
  } catch (err) { next(err); }
}

async function getWeeklyTrends(req, res, next) {
  try {
    const data = await dashboardService.getWeeklyTrends(req.user);
    return successResponse(res, data, 'Weekly trends fetched.');
  } catch (err) { next(err); }
}

async function getRecentActivity(req, res, next) {
  try {
    const { limit = 10 } = req.query;
    const data = await dashboardService.getRecentActivity(req.user, { limit: +limit });
    return successResponse(res, data, 'Recent activity fetched.');
  } catch (err) { next(err); }
}

module.exports = { getSummary, getCategoryBreakdown, getMonthlyTrends, getWeeklyTrends, getRecentActivity };

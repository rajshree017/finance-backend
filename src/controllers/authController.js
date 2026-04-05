// src/controllers/authController.js
const authService = require('../services/authService');
const { successResponse, errorResponse } = require('../utils/response');

async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    const result = await authService.register({ name, email, password, role });
    return successResponse(res, result, 'Registration successful.', 201);
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await authService.login({ email, password });
    return successResponse(res, result, 'Login successful.');
  } catch (err) {
    next(err);
  }
}

function getMe(req, res) {
  return successResponse(res, req.user, 'Profile fetched successfully.');
}

module.exports = { register, login, getMe };

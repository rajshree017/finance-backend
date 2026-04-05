// src/controllers/userController.js
const userService = require('../services/userService');
const { successResponse, paginatedResponse } = require('../utils/response');

async function getAllUsers(req, res, next) {
  try {
    const { page = 1, limit = 20, role, status } = req.query;
    const { users, total } = await userService.getAllUsers({ page: +page, limit: +limit, role, status });
    return paginatedResponse(res, users, total, page, limit, 'Users fetched.');
  } catch (err) { next(err); }
}

async function getUserById(req, res, next) {
  try {
    const user = await userService.getUserById(req.params.id);
    return successResponse(res, user, 'User fetched.');
  } catch (err) { next(err); }
}

async function updateUser(req, res, next) {
  try {
    const user = await userService.updateUser(req.params.id, req.body, req.user);
    return successResponse(res, user, 'User updated.');
  } catch (err) { next(err); }
}

async function deleteUser(req, res, next) {
  try {
    await userService.deleteUser(req.params.id, req.user.id);
    return successResponse(res, null, 'User deleted.');
  } catch (err) { next(err); }
}

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };

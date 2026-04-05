// src/services/userService.js
const userModel = require('../models/userModel');

async function getAllUsers({ page, limit, role, status }) {
  return userModel.findAll({ page, limit, role, status });
}

async function getUserById(id) {
  const user = await userModel.findById(id);
  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }
  return user;
}

async function updateUser(id, fields, requestingUser) {
  const target = await userModel.findById(id);
  if (!target) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }
  if (requestingUser.id === id && fields.status === 'inactive') {
    const err = new Error('You cannot deactivate your own account.');
    err.statusCode = 400;
    throw err;
  }
  return userModel.update(id, fields);
}

async function deleteUser(id, requestingUserId) {
  if (id === requestingUserId) {
    const err = new Error('You cannot delete your own account.');
    err.statusCode = 400;
    throw err;
  }
  const user = await userModel.findById(id);
  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }
  return userModel.remove(id);
}

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };

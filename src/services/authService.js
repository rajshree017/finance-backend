// src/services/authService.js
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { generateToken } = require('../utils/jwt');
const userModel = require('../models/userModel');

async function register({ name, email, password, role = 'viewer' }) {
  const existing = await userModel.findByEmail(email);
  if (existing) {
    const err = new Error('An account with this email already exists.');
    err.statusCode = 409;
    throw err;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await userModel.create({ id: uuidv4(), name, email, passwordHash, role });
  const token = generateToken({ userId: user.id, role: user.role });
  return { user, token };
}

async function login({ email, password }) {
  const user = await userModel.findByEmail(email);
  if (!user) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }
  if (user.status !== 'active') {
    const err = new Error('Account is inactive.');
    err.statusCode = 403;
    throw err;
  }
  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }
  const { password_hash, ...safeUser } = user;
  const token = generateToken({ userId: safeUser.id, role: safeUser.role });
  return { user: safeUser, token };
}

module.exports = { register, login };

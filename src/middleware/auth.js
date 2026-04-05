// src/middleware/auth.js
const { verifyToken } = require('../utils/jwt');
const { errorResponse } = require('../utils/response');
const { dbGet } = require('../utils/database');

async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(res, 'Access denied. No token provided.', 401);
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    const user = await dbGet(
      'SELECT id, name, email, role, status FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (!user) return errorResponse(res, 'User not found.', 401);
    if (user.status !== 'active') return errorResponse(res, 'Account is inactive.', 403);

    req.user = user;
    next();
  } catch (err) {
    return errorResponse(res, 'Invalid or expired token.', 401);
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return errorResponse(res, 'Authentication required.', 401);
    if (!roles.includes(req.user.role)) {
      return errorResponse(res, `Access denied. Required roles: ${roles.join(', ')}.`, 403);
    }
    next();
  };
}

module.exports = { authenticate, authorize };

// src/models/userModel.js
const { dbGet, dbAll, dbRun } = require('../utils/database');

async function findByEmail(email) {
  return dbGet('SELECT * FROM users WHERE email = ?', [email]);
}

async function findById(id) {
  return dbGet(
    'SELECT id, name, email, role, status, created_at, updated_at FROM users WHERE id = ?',
    [id]
  );
}

async function findAll({ page = 1, limit = 20, role, status } = {}) {
  const offset = (page - 1) * limit;
  const conditions = [];
  const params = [];

  if (role) { conditions.push('role = ?'); params.push(role); }
  if (status) { conditions.push('status = ?'); params.push(status); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRow = await dbGet(`SELECT COUNT(*) as count FROM users ${where}`, params);
  const total = countRow.count;
  const users = await dbAll(
    `SELECT id, name, email, role, status, created_at, updated_at FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return { users, total };
}

async function create({ id, name, email, passwordHash, role }) {
  await dbRun(
    'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
    [id, name, email, passwordHash, role]
  );
  return findById(id);
}

async function update(id, fields) {
  const allowed = ['name', 'role', 'status'];
  const updates = [];
  const values = [];

  for (const key of allowed) {
    if (fields[key] !== undefined) {
      updates.push(`${key} = ?`);
      values.push(fields[key]);
    }
  }

  if (updates.length === 0) return findById(id);

  updates.push("updated_at = datetime('now')");
  values.push(id);

  await dbRun(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
  return findById(id);
}

async function remove(id) {
  const result = await dbRun('DELETE FROM users WHERE id = ?', [id]);
  return result.changes > 0;
}

module.exports = { findByEmail, findById, findAll, create, update, remove };

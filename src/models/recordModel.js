// src/models/recordModel.js
const { dbGet, dbAll, dbRun } = require('../utils/database');

async function findById(id) {
  return dbGet(
    'SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0',
    [id]
  );
}

async function findAll({ page = 1, limit = 20, userId, type, category, startDate, endDate, search } = {}) {
  const offset = (page - 1) * limit;
  const conditions = ['r.is_deleted = 0'];
  const params = [];

  if (userId) { conditions.push('r.user_id = ?'); params.push(userId); }
  if (type) { conditions.push('r.type = ?'); params.push(type); }
  if (category) { conditions.push('r.category = ?'); params.push(category); }
  if (startDate) { conditions.push('r.date >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('r.date <= ?'); params.push(endDate); }
  if (search) {
    conditions.push('(r.notes LIKE ? OR r.category LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const countRow = await dbGet(
    `SELECT COUNT(*) as count FROM financial_records r ${where}`,
    params
  );
  const total = countRow.count;

  const records = await dbAll(
    `SELECT r.*, u.name as user_name FROM financial_records r
     JOIN users u ON r.user_id = u.id
     ${where} ORDER BY r.date DESC, r.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return { records, total };
}

async function create({ id, userId, amount, type, category, date, notes }) {
  await dbRun(
    'INSERT INTO financial_records (id, user_id, amount, type, category, date, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, userId, amount, type, category, date, notes || null]
  );
  return findById(id);
}

async function update(id, fields) {
  const allowed = ['amount', 'type', 'category', 'date', 'notes'];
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

  await dbRun(
    `UPDATE financial_records SET ${updates.join(', ')} WHERE id = ? AND is_deleted = 0`,
    values
  );
  return findById(id);
}

async function softDelete(id) {
  const result = await dbRun(
    "UPDATE financial_records SET is_deleted = 1, updated_at = datetime('now') WHERE id = ? AND is_deleted = 0",
    [id]
  );
  return result.changes > 0;
}

module.exports = { findById, findAll, create, update, softDelete };

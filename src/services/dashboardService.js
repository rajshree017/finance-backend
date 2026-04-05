// src/services/dashboardService.js
const { dbGet, dbAll } = require('../utils/database');

async function getSummary(requestingUser, { startDate, endDate } = {}) {
  const conditions = ['is_deleted = 0'];
  const params = [];

  if (requestingUser.role !== 'admin') {
    conditions.push('user_id = ?');
    params.push(requestingUser.id);
  }
  if (startDate) { conditions.push('date >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('date <= ?'); params.push(endDate); }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const totals = await dbGet(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
      COUNT(*) AS total_records
    FROM financial_records ${where}
  `, params);

  totals.net_balance = parseFloat((totals.total_income - totals.total_expenses).toFixed(2));
  totals.total_income = parseFloat(totals.total_income.toFixed(2));
  totals.total_expenses = parseFloat(totals.total_expenses.toFixed(2));
  return totals;
}

async function getCategoryBreakdown(requestingUser, { startDate, endDate, type } = {}) {
  const conditions = ['is_deleted = 0'];
  const params = [];

  if (requestingUser.role !== 'admin') { conditions.push('user_id = ?'); params.push(requestingUser.id); }
  if (type) { conditions.push('type = ?'); params.push(type); }
  if (startDate) { conditions.push('date >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('date <= ?'); params.push(endDate); }

  const where = `WHERE ${conditions.join(' AND ')}`;
  return dbAll(`
    SELECT category, type, COUNT(*) AS count,
           ROUND(SUM(amount), 2) AS total, ROUND(AVG(amount), 2) AS average
    FROM financial_records ${where}
    GROUP BY category, type ORDER BY total DESC
  `, params);
}

async function getMonthlyTrends(requestingUser, { months = 6 } = {}) {
  const conditions = ['is_deleted = 0', `date >= date('now', '-${parseInt(months)} months')`];
  const params = [];

  if (requestingUser.role !== 'admin') { conditions.push('user_id = ?'); params.push(requestingUser.id); }

  const where = `WHERE ${conditions.join(' AND ')}`;
  return dbAll(`
    SELECT strftime('%Y-%m', date) AS month,
           ROUND(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 2) AS income,
           ROUND(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 2) AS expenses,
           ROUND(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 2) AS net
    FROM financial_records ${where}
    GROUP BY strftime('%Y-%m', date) ORDER BY month ASC
  `, params);
}

async function getWeeklyTrends(requestingUser) {
  const conditions = ["is_deleted = 0", "date >= date('now', '-8 weeks')"];
  const params = [];

  if (requestingUser.role !== 'admin') { conditions.push('user_id = ?'); params.push(requestingUser.id); }

  const where = `WHERE ${conditions.join(' AND ')}`;
  return dbAll(`
    SELECT strftime('%Y-W%W', date) AS week,
           ROUND(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 2) AS income,
           ROUND(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 2) AS expenses
    FROM financial_records ${where}
    GROUP BY strftime('%Y-W%W', date) ORDER BY week ASC
  `, params);
}

async function getRecentActivity(requestingUser, { limit = 10 } = {}) {
  const conditions = ['r.is_deleted = 0'];
  const params = [];

  if (requestingUser.role !== 'admin') { conditions.push('r.user_id = ?'); params.push(requestingUser.id); }
  params.push(parseInt(limit));

  const where = `WHERE ${conditions.join(' AND ')}`;
  return dbAll(`
    SELECT r.id, r.amount, r.type, r.category, r.date, r.notes, r.created_at, u.name AS user_name
    FROM financial_records r JOIN users u ON r.user_id = u.id
    ${where} ORDER BY r.created_at DESC LIMIT ?
  `, params);
}

module.exports = { getSummary, getCategoryBreakdown, getMonthlyTrends, getWeeklyTrends, getRecentActivity };

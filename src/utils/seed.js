// src/utils/seed.js
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { initializeSchema, dbRun, closeDb } = require('./database');

async function seed() {
  console.log('Initializing database...');
  await initializeSchema();

  console.log('Seeding database...');

  await dbRun('DELETE FROM financial_records');
  await dbRun('DELETE FROM users');

  const hashedPassword = await bcrypt.hash('password123', 10);

  const users = [
    { id: uuidv4(), name: 'Admin User', email: 'admin@finance.com', role: 'admin' },
    { id: uuidv4(), name: 'Analyst User', email: 'analyst@finance.com', role: 'analyst' },
    { id: uuidv4(), name: 'Viewer User', email: 'viewer@finance.com', role: 'viewer' },
  ];

  for (const user of users) {
    await dbRun(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [user.id, user.name, user.email, hashedPassword, user.role]
    );
  }

  const adminId = users[0].id;
  const sampleRecords = [
    { amount: 50000, type: 'income', category: 'salary', date: '2026-03-01', notes: 'March salary' },
    { amount: 1200, type: 'expense', category: 'rent', date: '2026-03-05', notes: 'Monthly rent' },
    { amount: 800, type: 'expense', category: 'groceries', date: '2026-03-10', notes: 'Weekly groceries' },
    { amount: 15000, type: 'income', category: 'freelance', date: '2026-03-15', notes: 'Freelance project' },
    { amount: 500, type: 'expense', category: 'utilities', date: '2026-03-20', notes: 'Electricity bill' },
    { amount: 50000, type: 'income', category: 'salary', date: '2026-02-01', notes: 'Feb salary' },
    { amount: 1200, type: 'expense', category: 'rent', date: '2026-02-05', notes: 'Monthly rent' },
    { amount: 3000, type: 'income', category: 'investment', date: '2026-02-20', notes: 'Dividend income' },
    { amount: 700, type: 'expense', category: 'entertainment', date: '2026-02-25', notes: 'Movies and dining' },
    { amount: 2000, type: 'expense', category: 'medical', date: '2026-01-15', notes: 'Doctor visit' },
  ];

  for (const r of sampleRecords) {
    await dbRun(
      'INSERT INTO financial_records (id, user_id, amount, type, category, date, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [uuidv4(), adminId, r.amount, r.type, r.category, r.date, r.notes]
    );
  }

  console.log('\nSeed completed!');
  console.log('Test accounts:');
  users.forEach(u => console.log(`  ${u.role}: ${u.email} / password123`));

  setTimeout(() => { closeDb(); process.exit(0); }, 500);
}

seed().catch(err => { console.error(err); process.exit(1); });

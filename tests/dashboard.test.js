// tests/dashboard.test.js
const request = require('supertest');
const path = require('path');
const fs = require('fs');

process.env.DB_PATH = path.join(__dirname, '../data/test_dashboard.db');
process.env.JWT_SECRET = 'test-secret';

const app = require('../src/app');
const { closeDb } = require('../src/utils/database');

afterAll(() => {
  closeDb();
  try { fs.unlinkSync(process.env.DB_PATH); } catch (_) {}
});

async function registerAndLogin(role, email) {
  await request(app).post('/api/auth/register').send({
    name: `${role} User`,
    email,
    password: 'password123',
    role,
  });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
  return res.body.data.token;
}

describe('Dashboard Routes', () => {
  let adminToken, analystToken, viewerToken;

  beforeAll(async () => {
    adminToken = await registerAndLogin('admin', 'admin_dash@test.com');
    analystToken = await registerAndLogin('analyst', 'analyst_dash@test.com');
    viewerToken = await registerAndLogin('viewer', 'viewer_dash@test.com');

    // Create some records as analyst
    const records = [
      { amount: 5000, type: 'income', category: 'salary', date: '2026-03-01' },
      { amount: 200, type: 'expense', category: 'groceries', date: '2026-03-10' },
      { amount: 1000, type: 'income', category: 'freelance', date: '2026-02-15' },
      { amount: 800, type: 'expense', category: 'rent', date: '2026-02-01' },
    ];

    for (const r of records) {
      await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${analystToken}`)
        .send(r);
    }
  });

  describe('GET /api/dashboard/summary', () => {
    it('viewer should access summary', async () => {
      const res = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${viewerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('total_income');
      expect(res.body.data).toHaveProperty('total_expenses');
      expect(res.body.data).toHaveProperty('net_balance');
    });

    it('analyst summary should reflect their records', async () => {
      const res = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.total_income).toBe(6000);
      expect(res.body.data.total_expenses).toBe(1000);
      expect(res.body.data.net_balance).toBe(5000);
    });

    it('should support date range filtering', async () => {
      const res = await request(app)
        .get('/api/dashboard/summary?startDate=2026-03-01&endDate=2026-03-31')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.total_income).toBe(5000);
    });
  });

  describe('GET /api/dashboard/categories', () => {
    it('analyst should access category breakdown', async () => {
      const res = await request(app)
        .get('/api/dashboard/categories')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
    });

    it('viewer should NOT access category breakdown', async () => {
      const res = await request(app)
        .get('/api/dashboard/categories')
        .set('Authorization', `Bearer ${viewerToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/dashboard/trends/monthly', () => {
    it('analyst should get monthly trends', async () => {
      const res = await request(app)
        .get('/api/dashboard/trends/monthly?months=3')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
    });

    it('viewer should NOT access monthly trends', async () => {
      const res = await request(app)
        .get('/api/dashboard/trends/monthly')
        .set('Authorization', `Bearer ${viewerToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/dashboard/activity', () => {
    it('all users should access recent activity', async () => {
      const res = await request(app)
        .get('/api/dashboard/activity')
        .set('Authorization', `Bearer ${viewerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
    });

    it('should respect limit parameter', async () => {
      const res = await request(app)
        .get('/api/dashboard/activity?limit=2')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeLessThanOrEqual(2);
    });
  });
});

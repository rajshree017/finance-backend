// tests/records.test.js
const request = require('supertest');
const path = require('path');
const fs = require('fs');

process.env.DB_PATH = path.join(__dirname, '../data/test_records.db');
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

describe('Financial Records Routes', () => {
  let adminToken, analystToken, viewerToken;
  let createdRecordId;

  const sampleRecord = {
    amount: 1500.50,
    type: 'income',
    category: 'salary',
    date: '2026-01-15',
    notes: 'Monthly salary',
  };

  beforeAll(async () => {
    adminToken = await registerAndLogin('admin', 'admin_rec@test.com');
    analystToken = await registerAndLogin('analyst', 'analyst_rec@test.com');
    viewerToken = await registerAndLogin('viewer', 'viewer_rec@test.com');
  });

  describe('POST /api/records', () => {
    it('analyst should create a record', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${analystToken}`)
        .send(sampleRecord);
      expect(res.status).toBe(201);
      expect(res.body.data.amount).toBe(1500.50);
      expect(res.body.data.category).toBe('salary');
      createdRecordId = res.body.data.id;
    });

    it('viewer should NOT be able to create a record', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send(sampleRecord);
      expect(res.status).toBe(403);
    });

    it('should return 422 for invalid amount', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${analystToken}`)
        .send({ ...sampleRecord, amount: -100 });
      expect(res.status).toBe(422);
    });

    it('should return 422 for invalid type', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${analystToken}`)
        .send({ ...sampleRecord, type: 'transfer' });
      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/records', () => {
    it('should return records for the authenticated user', async () => {
      const res = await request(app)
        .get('/api/records')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.pagination).toBeDefined();
    });

    it('should filter by type', async () => {
      const res = await request(app)
        .get('/api/records?type=income')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
      res.body.data.forEach(r => expect(r.type).toBe('income'));
    });

    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/records');
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/records/:id', () => {
    it('owner should access their record', async () => {
      const res = await request(app)
        .get(`/api/records/${createdRecordId}`)
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdRecordId);
    });

    it('another user should NOT access analyst record', async () => {
      const res = await request(app)
        .get(`/api/records/${createdRecordId}`)
        .set('Authorization', `Bearer ${viewerToken}`);
      expect(res.status).toBe(403);
    });

    it('admin should access any record', async () => {
      const res = await request(app)
        .get(`/api/records/${createdRecordId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
    });
  });

  describe('PATCH /api/records/:id', () => {
    it('analyst should update their own record', async () => {
      const res = await request(app)
        .patch(`/api/records/${createdRecordId}`)
        .set('Authorization', `Bearer ${analystToken}`)
        .send({ amount: 2000, notes: 'Updated salary' });
      expect(res.status).toBe(200);
      expect(res.body.data.amount).toBe(2000);
    });

    it('viewer should NOT update records', async () => {
      const res = await request(app)
        .patch(`/api/records/${createdRecordId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ amount: 3000 });
      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/records/:id', () => {
    it('analyst should soft-delete their own record', async () => {
      const res = await request(app)
        .delete(`/api/records/${createdRecordId}`)
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(200);
    });

    it('deleted record should not be accessible', async () => {
      const res = await request(app)
        .get(`/api/records/${createdRecordId}`)
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.status).toBe(404);
    });
  });
});

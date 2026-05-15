import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import cors from 'cors';
import { getDb, closeDb } from '../src/config/database.js';
import { initDatabase } from '../src/scripts/initDb.js';
import authRoutes from '../src/routes/auth.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use(errorHandler);

beforeAll(() => {
  // 使用内存数据库或临时文件
  process.env.DB_PATH = './data/test-database.sqlite';
  getDb();
  initDatabase();
});

afterAll(() => {
  closeDb();
  // 清理测试数据库
  const fs = require('fs');
  try { fs.unlinkSync('./data/test-database.sqlite'); } catch { /* ignore */ }
});

describe('POST /api/auth/login', () => {
  it('should login successfully with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: '123456' });

    expect(res.status).toBe(200);
    expect(res.body.code).toBe(200);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.userInfo.username).toBe('admin');
    expect(res.body.data.userInfo.role).toBe('admin');
    expect(res.body.data.userInfo.permissions).toBeInstanceOf(Array);
    expect(res.body.data.userInfo.permissions.length).toBeGreaterThan(0);
  });

  it('should return 401 for wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe(401);
  });

  it('should return 400 for missing fields', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin' });

    expect(res.status).toBe(400);
  });

  it('should return different permissions for different roles', async () => {
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: '123456' });

    const viewerRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'viewer', password: '123456' });

    const adminPerms = adminRes.body.data.userInfo.permissions;
    const viewerPerms = viewerRes.body.data.userInfo.permissions;

    // Admin should have more permissions than viewer
    expect(adminPerms.length).toBeGreaterThan(viewerPerms.length);
    // Viewer should not have delete permissions
    expect(viewerPerms).not.toContain('user:delete');
    // Admin should have all permissions
    expect(adminPerms).toContain('user:delete');
    expect(adminPerms).toContain('user:create');
  });
});

describe('GET /api/auth/profile', () => {
  let token: string;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: '123456' });
    token = res.body.data.token;
  });

  it('should return profile with valid token', async () => {
    const res = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.username).toBe('admin');
    expect(res.body.data.permissions).toBeInstanceOf(Array);
  });

  it('should return 401 without token', async () => {
    const res = await request(app)
      .get('/api/auth/profile');

    expect(res.status).toBe(401);
  });

  it('should return 401 with invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', 'Bearer invalid-token-here');

    expect(res.status).toBe(401);
  });
});

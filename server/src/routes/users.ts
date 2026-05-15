import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../config/database.js';
import { authMiddleware, permissionMiddleware } from '../middleware/auth.js';
import { sendNotification } from '../services/websocket.js';
import type { AuthRequest } from '../types/index.js';

const router: Router = Router();

router.use(authMiddleware);

router.get('/', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { page = '1', pageSize = '10', username, status, role } = req.query as Record<string, string | undefined>;
    const db = getDb();

    let where = 'WHERE 1=1';
    const params: (string | number)[] = [];

    if (username) {
      where += ' AND username LIKE ?';
      params.push(`%${username}%`);
    }
    if (status && status !== 'all') {
      where += ' AND status = ?';
      params.push(status);
    }
    if (role) {
      where += ' AND role = ?';
      params.push(role);
    }

    const total = (db.prepare(`SELECT COUNT(*) as count FROM users ${where}`).get(...params) as { count: number }).count;

    const offset = (Number(page) - 1) * Number(pageSize);
    const list = db.prepare(
      `SELECT id, username, email, role, status, created_at FROM users ${where} ORDER BY id DESC LIMIT ? OFFSET ?`
    ).all(...params, Number(pageSize), offset);

    res.json({
      code: 200,
      data: { list, total, page: Number(page), pageSize: Number(pageSize) },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT id, username, email, role, status, created_at FROM users WHERE id = ?').get(req.params.id);

    if (!user) {
      res.status(404).json({ code: 404, message: '用户不存在' });
      return;
    }

    res.json({ code: 200, data: user });
  } catch (err) {
    next(err);
  }
});

router.post('/', permissionMiddleware('user:create'), (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { username, password, email, role, status } = req.body as {
      username: string;
      password?: string;
      email?: string;
      role?: string;
      status?: string;
    };
    const db = getDb();

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) {
      res.status(400).json({ code: 400, message: '用户名已存在' });
      return;
    }

    const hashedPassword = bcrypt.hashSync(password || '123456', 10);

    const result = db.prepare(
      'INSERT INTO users (username, password, email, role, status) VALUES (?, ?, ?, ?, ?)'
    ).run(username, hashedPassword, email || null, role || 'viewer', status || 'active');

    res.json({ code: 200, data: { id: result.lastInsertRowid }, message: '创建成功' });

    // 通知管理员
    sendNotification({
      role: 'admin',
      title: '新用户创建',
      content: `用户 ${username} 已被创建`,
      level: 'success',
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', permissionMiddleware('user:edit'), (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { email, role, status } = req.body as { email?: string; role?: string; status?: string };
    const db = getDb();

    db.prepare(
      'UPDATE users SET email = ?, role = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(email, role, status, req.params.id);

    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', permissionMiddleware('user:delete'), (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
    if (!user) {
      res.status(404).json({ code: 404, message: '用户不存在' });
      return;
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    next(err);
  }
});

export default router;

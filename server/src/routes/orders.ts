import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { getDb } from '../config/database.js';
import { authMiddleware } from '../middleware/auth.js';
import type { AuthRequest } from '../types/index.js';

const router: Router = Router();

router.use(authMiddleware);

router.get('/', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { page = '1', pageSize = '10', status } = req.query as Record<string, string | undefined>;
    const db = getDb();

    let where = 'WHERE 1=1';
    const params: string[] = [];

    if (status && status !== 'all') {
      where += ' AND status = ?';
      params.push(status);
    }

    const total = (db.prepare(`SELECT COUNT(*) as count FROM orders ${where}`).get(...params) as { count: number }).count;
    const offset = (Number(page) - 1) * Number(pageSize);
    const list = db.prepare(
      `SELECT o.id, o.product_name, o.amount, o.status, o.created_at, u.username 
       FROM orders o LEFT JOIN users u ON o.user_id = u.id
       ${where} ORDER BY o.id DESC LIMIT ? OFFSET ?`
    ).all(...params, Number(pageSize), offset);

    res.json({
      code: 200,
      data: { list, total, page: Number(page), pageSize: Number(pageSize) },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { user_id, product_name, amount, status } = req.body as {
      user_id?: number;
      product_name: string;
      amount: number;
      status?: string;
    };
    const db = getDb();

    const result = db.prepare(
      'INSERT INTO orders (user_id, product_name, amount, status) VALUES (?, ?, ?, ?)'
    ).run(user_id || null, product_name, amount, status || 'pending');

    res.json({ code: 200, data: { id: result.lastInsertRowid }, message: '创建成功' });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body as { status: string };
    const db = getDb();

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    next(err);
  }
});

export default router;

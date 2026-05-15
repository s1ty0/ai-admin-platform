import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { getDb } from '../config/database.js';
import { authMiddleware } from '../middleware/auth.js';
import type { AuthRequest } from '../types/index.js';

const router: Router = Router();

router.use(authMiddleware);

router.get('/', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { page = '1', pageSize = '10', category } = req.query as Record<string, string | undefined>;
    const db = getDb();

    let where = 'WHERE 1=1';
    const params: string[] = [];

    if (category) {
      where += ' AND category = ?';
      params.push(category);
    }

    const total = (db.prepare(`SELECT COUNT(*) as count FROM documents ${where}`).get(...params) as { count: number }).count;
    const offset = (Number(page) - 1) * Number(pageSize);
    const list = db.prepare(
      `SELECT id, title, category, created_at, updated_at FROM documents ${where} ORDER BY id DESC LIMIT ? OFFSET ?`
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
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);

    if (!doc) {
      res.status(404).json({ code: 404, message: '文档不存在' });
      return;
    }

    res.json({ code: 200, data: doc });
  } catch (err) {
    next(err);
  }
});

router.post('/', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { title, content, category } = req.body as { title: string; content?: string; category?: string };
    const db = getDb();

    const result = db.prepare(
      'INSERT INTO documents (title, content, category) VALUES (?, ?, ?)'
    ).run(title, content || null, category || null);

    res.json({ code: 200, data: { id: result.lastInsertRowid }, message: '创建成功' });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { title, content, category } = req.body as { title: string; content?: string; category?: string };
    const db = getDb();

    db.prepare(
      'UPDATE documents SET title = ?, content = ?, category = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(title, content || null, category || null, req.params.id);

    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM documents WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    next(err);
  }
});

export default router;

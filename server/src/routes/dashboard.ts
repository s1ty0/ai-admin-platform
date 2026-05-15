import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { getDb } from '../config/database.js';
import { authMiddleware } from '../middleware/auth.js';
import type { AuthRequest } from '../types/index.js';

const router: Router = Router();

router.use(authMiddleware);

router.get('/statistics', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();

    const totalUsers = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
    const totalOrders = (db.prepare('SELECT COUNT(*) as count FROM orders').get() as { count: number }).count;
    const totalRevenue = (db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM orders WHERE status = 'completed'").get() as { total: number }).total;
    const lastMonthRevenue = (db.prepare(
      `SELECT COALESCE(SUM(amount), 0) as total FROM orders 
       WHERE status = 'completed' AND created_at >= date('now', '-60 days') AND created_at < date('now', '-30 days')`
    ).get() as { total: number }).total;
    const thisMonthRevenue = (db.prepare(
      `SELECT COALESCE(SUM(amount), 0) as total FROM orders 
       WHERE status = 'completed' AND created_at >= date('now', '-30 days')`
    ).get() as { total: number }).total;

    const growthRate = lastMonthRevenue > 0
      ? (thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue
      : 0.12;

    res.json({
      code: 200,
      data: {
        totalUsers,
        totalOrders,
        totalRevenue: Number(totalRevenue).toFixed(2),
        growthRate: Number(growthRate.toFixed(4)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/trend', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { days = '7' } = req.query as { days?: string };
    const db = getDb();

    const rows = db.prepare(
      `SELECT date, SUM(page_views) as page_views, SUM(unique_visitors) as unique_visitors
       FROM analytics
       WHERE date >= date('now', '-' || ? || ' days')
       GROUP BY date
       ORDER BY date ASC`
    ).all(Number(days)) as { date: string; page_views: number; unique_visitors: number }[];

    const dates = rows.map(r => r.date);
    const pageViews = rows.map(r => r.page_views);
    const visitors = rows.map(r => r.unique_visitors);

    res.json({
      code: 200,
      data: { dates, pageViews, visitors },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/source-distribution', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();

    const rows = db.prepare(
      `SELECT source, SUM(unique_visitors) as value FROM analytics GROUP BY source ORDER BY value DESC`
    ).all() as { source: string; value: number }[];

    res.json({
      code: 200,
      data: rows.map(r => ({ name: r.source, value: r.value })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/order-stats', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();

    const statusStats = db.prepare(
      `SELECT status, COUNT(*) as count, SUM(amount) as total FROM orders GROUP BY status`
    ).all();

    const dailyOrders = db.prepare(
      `SELECT date(created_at) as date, COUNT(*) as count, SUM(amount) as total 
       FROM orders 
       WHERE created_at >= date('now', '-30 days')
       GROUP BY date(created_at)
       ORDER BY date ASC`
    ).all();

    res.json({
      code: 200,
      data: { statusStats, dailyOrders },
    });
  } catch (err) {
    next(err);
  }
});

export default router;

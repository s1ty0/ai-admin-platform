import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../config/database.js';
import { generateToken, authMiddleware } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import type { AuthRequest } from '../types/index.js';

const router: Router = Router();

router.post('/login', authLimiter, (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username || !password) {
      res.status(400).json({ code: 400, message: '用户名和密码不能为空' });
      return;
    }

    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as
      | { id: number; username: string; password: string; role: string; email: string; status: string }
      | undefined;

    if (!user || !bcrypt.compareSync(password, user.password)) {
      res.status(401).json({ code: 401, message: '用户名或密码错误' });
      return;
    }

    if (user.status !== 'active') {
      res.status(403).json({ code: 403, message: '账号已被禁用' });
      return;
    }

    const token = generateToken({ id: user.id, username: user.username, role: user.role });

    // 查询该角色的权限码列表
    const permissions = db.prepare(
      'SELECT permission_code FROM role_permissions WHERE role = ?'
    ).all(user.role) as { permission_code: string }[];
    const permissionCodes = permissions.map(p => p.permission_code);

    res.json({
      code: 200,
      data: {
        token,
        userInfo: {
          id: user.id,
          username: user.username,
          role: user.role,
          email: user.email,
          permissions: permissionCodes,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/profile', authMiddleware, (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    const user = db.prepare(
      'SELECT id, username, email, role, status, created_at FROM users WHERE id = ?'
    ).get(req.user!.id) as { id: number; username: string; email: string; role: string; status: string; created_at: string } | undefined;

    if (!user) {
      res.status(404).json({ code: 404, message: '用户不存在' });
      return;
    }

    const permissions = db.prepare(
      'SELECT permission_code FROM role_permissions WHERE role = ?'
    ).all(user.role) as { permission_code: string }[];
    const permissionCodes = permissions.map(p => p.permission_code);

    res.json({ code: 200, data: { ...user, permissions: permissionCodes } });
  } catch (err) {
    next(err);
  }
});

export default router;

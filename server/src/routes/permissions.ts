import { Router } from 'express';
import type { Router as RouterType, Response, NextFunction } from 'express';
import { getDb } from '../config/database.js';
import { authMiddleware, permissionMiddleware } from '../middleware/auth.js';
import type { AuthRequest } from '../types/index.js';

const router: RouterType = Router();

router.use(authMiddleware);

/** 获取所有权限列表（管理员用） */
router.get('/', permissionMiddleware('settings:view'), (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    const permissions = db.prepare('SELECT * FROM permissions ORDER BY module, code').all();
    res.json({ code: 200, data: permissions });
  } catch (err) {
    next(err);
  }
});

/** 获取指定角色的权限码列表 */
router.get('/role/:role', permissionMiddleware('settings:view'), (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    const rolePerms = db.prepare(
      'SELECT permission_code FROM role_permissions WHERE role = ?'
    ).all(req.params.role) as { permission_code: string }[];

    res.json({ code: 200, data: rolePerms.map(p => p.permission_code) });
  } catch (err) {
    next(err);
  }
});

/** 更新角色的权限配置 */
router.put('/role/:role', permissionMiddleware('settings:edit'), (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { permissions } = req.body as { permissions: string[] };
    const { role } = req.params;
    const db = getDb();

    // 事务：先删除旧权限，再插入新权限
    const deleteStmt = db.prepare('DELETE FROM role_permissions WHERE role = ?');
    const insertStmt = db.prepare('INSERT INTO role_permissions (role, permission_code) VALUES (?, ?)');

    const transaction = db.transaction(() => {
      deleteStmt.run(role);
      for (const code of permissions) {
        insertStmt.run(role, code);
      }
    });

    transaction();

    res.json({ code: 200, message: '权限更新成功' });
  } catch (err) {
    next(err);
  }
});

export default router;

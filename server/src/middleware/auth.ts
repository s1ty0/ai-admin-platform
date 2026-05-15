import jwt from 'jsonwebtoken';
import type { Response, NextFunction } from 'express';
import config from '../config/index.js';
import { getDb } from '../config/database.js';
import type { AuthRequest, AuthUser } from '../types/index.js';

export function generateToken(payload: Omit<AuthUser, 'iat' | 'exp'>): string {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn
  } as jwt.SignOptions);
}

export function verifyToken(token: string): AuthUser {
  return jwt.verify(token, config.jwtSecret) as AuthUser;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ code: 401, message: '未提供认证令牌' });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'TokenExpiredError') {
      res.status(401).json({ code: 401, message: '令牌已过期' });
      return;
    }
    res.status(401).json({ code: 401, message: '无效令牌' });
  }
}

export function roleMiddleware(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未认证' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ code: 403, message: '权限不足' });
      return;
    }
    next();
  };
}

/**
 * 细粒度权限中间件 — 基于 permission code 校验
 * 用法: permissionMiddleware('user:delete')
 */
export function permissionMiddleware(...requiredPermissions: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未认证' });
      return;
    }

    const db = getDb();

    const userPermissions = db.prepare(
      'SELECT permission_code FROM role_permissions WHERE role = ?'
    ).all(req.user.role) as { permission_code: string }[];

    const permCodes = userPermissions.map(p => p.permission_code);

    const hasPermission = requiredPermissions.every(p => permCodes.includes(p));
    if (!hasPermission) {
      res.status(403).json({
        code: 403,
        message: '权限不足',
        required: requiredPermissions,
      });
      return;
    }

    next();
  };
}

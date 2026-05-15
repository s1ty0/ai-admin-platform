import type { Request, Response, NextFunction } from 'express';

interface AppError extends Error {
  statusCode?: number;
}

export function errorHandler(err: AppError, req: Request, res: Response, _next: NextFunction): void {  // eslint-disable-line @typescript-eslint/no-unused-vars
  console.error(`[Error] ${req.method} ${req.url}:`, err.message);

  if (err.name === 'UnauthorizedError') {
    res.status(401).json({ code: 401, message: '认证失败' });
    return;
  }

  if (err.name === 'ValidationError') {
    res.status(400).json({ code: 400, message: err.message });
    return;
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || '服务器内部错误';

  res.status(statusCode).json({
    code: statusCode,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ code: 404, message: `接口不存在: ${req.method} ${req.url}` });
}

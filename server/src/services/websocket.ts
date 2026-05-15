import { Server as SocketIOServer, Socket } from 'socket.io';
import type { Server } from 'http';
import { verifyToken } from '../middleware/auth.js';
import { getDb } from '../config/database.js';

let io: SocketIOServer | null = null;

// userId -> socketId 映射
const onlineUsers = new Map<number, string>();

export function setupWebSocket(server: Server): void {
  io = new SocketIOServer(server, {
    cors: {
      origin: ['http://localhost:5173', 'http://localhost:3000'],
      credentials: true,
    },
    path: '/socket.io',
  });

  // 认证中间件
  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    if (!token) {
      return next(new Error('未提供认证令牌'));
    }
    try {
      const user = verifyToken(token as string);
      (socket as Socket & { user: { id: number; username: string; role: string } }).user = user;
      next();
    } catch {
      next(new Error('认证失败'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as Socket & { user: { id: number; username: string; role: string } }).user;
    onlineUsers.set(user.id, socket.id);

    console.log(`[Socket.IO] User ${user.username}(${user.id}) connected`);

    // 广播在线用户数更新
    io!.emit('online:count', { count: onlineUsers.size });

    // 加入用户专属房间（用于定向推送）
    socket.join(`user:${user.id}`);
    // 加入角色房间
    socket.join(`role:${user.role}`);

    // 发送连接成功消息
    socket.emit('connected', {
      message: '连接成功',
      userId: user.id,
      onlineCount: onlineUsers.size,
    });

    // 心跳
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: Date.now() });
    });

    // 断开连接
    socket.on('disconnect', () => {
      onlineUsers.delete(user.id);
      console.log(`[Socket.IO] User ${user.username}(${user.id}) disconnected`);
      io!.emit('online:count', { count: onlineUsers.size });
    });
  });

  console.log('[Socket.IO] Server initialized');
}

/** 获取 Socket.IO 实例 */
export function getIO(): SocketIOServer | null {
  return io;
}

/** 获取在线用户数 */
export function getOnlineCount(): number {
  return onlineUsers.size;
}

/** 向指定用户推送通知 */
export function notifyUser(userId: number, event: string, data: Record<string, unknown>): void {
  io?.to(`user:${userId}`).emit(event, data);
}

/** 向指定角色推送通知 */
export function notifyRole(role: string, event: string, data: Record<string, unknown>): void {
  io?.to(`role:${role}`).emit(event, data);
}

/** 全局广播 */
export function broadcast(event: string, data: Record<string, unknown>): void {
  io?.emit(event, data);
}

/** 发送业务通知并持久化到数据库 */
export function sendNotification(options: {
  userId?: number;
  role?: string;
  broadcast?: boolean;
  title: string;
  content: string;
  level?: 'info' | 'success' | 'warning' | 'error';
}): void {
  const { userId, role, title, content, level = 'info' } = options;

  const notification = {
    type: 'notification',
    title,
    content,
    level,
    timestamp: Date.now(),
  };

  // 持久化到数据库
  try {
    const db = getDb();
    db.prepare(
      'INSERT INTO notifications (user_id, title, content, level) VALUES (?, ?, ?, ?)'
    ).run(userId || null, title, content, level);
  } catch {
    // 表可能还不存在，忽略
  }

  // 推送
  if (options.broadcast) {
    broadcast('notification', notification);
  } else if (userId) {
    notifyUser(userId, 'notification', notification);
  } else if (role) {
    notifyRole(role, 'notification', notification);
  }
}

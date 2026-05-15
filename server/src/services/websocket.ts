import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import type { IncomingMessage } from 'http';
import { verifyToken } from '../middleware/auth.js';

const clients = new Map<number, WebSocket>();

export function setupWebSocket(server: Server): void {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const token = url.searchParams.get('token');

    let userId: number | null = null;
    try {
      if (token) {
        const decoded = verifyToken(token);
        userId = decoded.id;
        clients.set(userId, ws);
        console.log(`[WS] User ${userId} connected`);
      }
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: '认证失败' }));
      ws.close();
      return;
    }

    ws.on('message', (data: Buffer) => {
      try {
        const msg = JSON.parse(data.toString());
        handleMessage(userId, msg);
      } catch (err) {
        console.error('[WS] Message parse error:', (err as Error).message);
      }
    });

    ws.on('close', () => {
      if (userId) {
        clients.delete(userId);
        console.log(`[WS] User ${userId} disconnected`);
      }
    });

    ws.send(JSON.stringify({
      type: 'connected',
      message: 'WebSocket连接成功',
      timestamp: Date.now(),
    }));
  });

  console.log('[WS] WebSocket server initialized');
}

function handleMessage(userId: number | null, msg: { type: string }): void {
  switch (msg.type) {
    case 'ping':
      if (userId) sendToUser(userId, { type: 'pong', timestamp: Date.now() });
      break;
    default:
      break;
  }
}

export function sendToUser(userId: number, data: Record<string, unknown>): void {
  const ws = clients.get(userId);
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

export function broadcast(data: Record<string, unknown>): void {
  for (const [, ws] of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }
}

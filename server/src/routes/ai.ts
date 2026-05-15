import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { getDb } from '../config/database.js';
import type { AuthRequest } from '../types/index.js';

const router: Router = Router();

router.use(authMiddleware);

router.post('/chat', aiLimiter, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { messages, session_id } = req.body as { messages?: { role: string; content: string }[]; session_id?: string };
    const aiGatewayUrl = process.env.AI_GATEWAY_URL || 'http://localhost:8000';

    const db = getDb();
    if (messages && messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      db.prepare(
        'INSERT INTO chat_logs (user_id, session_id, role, content) VALUES (?, ?, ?, ?)'
      ).run(req.user!.id, session_id || 'default', lastMsg.role, lastMsg.content);
    }

    const response = await fetch(`${aiGatewayUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: messages || [],
        user_id: String(req.user!.id),
        session_id: session_id || null,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[AI Proxy] Chat error ${response.status}:`, errText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Node.js fetch 返回 Web ReadableStream，需要用 Readable.fromWeb 转换
    const { Readable } = await import('stream');
    const nodeStream = Readable.fromWeb(response.body as import('stream/web').ReadableStream);

    nodeStream.on('data', (chunk: Buffer) => {
      res.write(chunk);
    });

    nodeStream.on('end', () => {
      res.end();
    });

    nodeStream.on('error', (err: Error) => {
      console.error('[AI Proxy] Stream error:', err.message);
      res.end();
    });
  } catch (err) {
    next(err);
  }
});

router.post('/text-to-sql', aiLimiter, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { query } = req.body as { query: string };
    const aiGatewayUrl = process.env.AI_GATEWAY_URL || 'http://localhost:8000';

    const response = await fetch(`${aiGatewayUrl}/api/ai/text-to-sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        user_id: String(req.user!.id),
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[AI Proxy] Text-to-SQL error ${response.status}:`, errText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    res.json({ code: 200, data });
  } catch (err) {
    next(err);
  }
});

router.post('/analysis', aiLimiter, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { type, params } = req.body as { type?: string; params?: Record<string, unknown> };
    const aiGatewayUrl = process.env.AI_GATEWAY_URL || 'http://localhost:8000';

    const response = await fetch(`${aiGatewayUrl}/api/ai/analysis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: type || 'operations',
        params: params || {},
        user_id: String(req.user!.id),
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[AI Proxy] Analysis error ${response.status}:`, errText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    res.json({ code: 200, data });
  } catch (err) {
    next(err);
  }
});

router.post('/rag-query', aiLimiter, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { query } = req.body as { query: string };
    const aiGatewayUrl = process.env.AI_GATEWAY_URL || 'http://localhost:8000';

    const response = await fetch(`${aiGatewayUrl}/api/ai/rag-query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        user_id: String(req.user!.id),
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[AI Proxy] RAG query error ${response.status}:`, errText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    res.json({ code: 200, data });
  } catch (err) {
    next(err);
  }
});

router.get('/chat-history', (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { session_id } = req.query as { session_id?: string };
    const db = getDb();

    let query = 'SELECT * FROM chat_logs WHERE user_id = ?';
    const params: (string | number)[] = [req.user!.id];

    if (session_id) {
      query += ' AND session_id = ?';
      params.push(session_id);
    }

    query += ' ORDER BY created_at ASC LIMIT 100';
    const logs = db.prepare(query).all(...params);

    res.json({ code: 200, data: logs });
  } catch (err) {
    next(err);
  }
});

export default router;

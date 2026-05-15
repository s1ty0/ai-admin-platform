import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import config from './config/index.js';
import { getDb, closeDb } from './config/database.js';
import { initDatabase } from './scripts/initDb.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { setupWebSocket } from './services/websocket.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import dashboardRoutes from './routes/dashboard.js';
import orderRoutes from './routes/orders.js';
import documentRoutes from './routes/documents.js';
import aiRoutes from './routes/ai.js';
import permissionRoutes from './routes/permissions.js';

const app = express();
const server = createServer(app);

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ code: 200, message: 'Server is running', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/permissions', permissionRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = config.port;

async function start(): Promise<void> {
  try {
    getDb();
    initDatabase();

    setupWebSocket(server);

    server.listen(PORT, () => {
      console.log(`[Server] Running on http://localhost:${PORT}`);
      console.log(`[Server] API base: http://localhost:${PORT}/api`);
      console.log(`[Server] WebSocket: ws://localhost:${PORT}/ws`);
    });
  } catch (err) {
    console.error('[Server] Failed to start:', err);
    process.exit(1);
  }
}

process.on('SIGINT', () => {
  closeDb();
  server.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  closeDb();
  server.close();
  process.exit(0);
});

start();

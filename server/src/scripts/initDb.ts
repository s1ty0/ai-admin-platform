import { getDb } from '../config/database.js';
import bcrypt from 'bcryptjs';

export function initDatabase(): void {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      email TEXT,
      role TEXT NOT NULL DEFAULT 'viewer',
      status TEXT NOT NULL DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      module TEXT NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS role_permissions (
      role TEXT NOT NULL,
      permission_code TEXT NOT NULL,
      PRIMARY KEY (role, permission_code),
      FOREIGN KEY (permission_code) REFERENCES permissions(code)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      product_name TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      page_views INTEGER DEFAULT 0,
      unique_visitors INTEGER DEFAULT 0,
      bounce_rate REAL DEFAULT 0,
      avg_duration REAL DEFAULT 0,
      source TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS chat_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      session_id TEXT,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      tokens_used INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT,
      category TEXT,
      file_path TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      content TEXT,
      level TEXT DEFAULT 'info',
      read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Seed permissions
  const permCount = db.prepare('SELECT COUNT(*) as count FROM permissions').get() as { count: number };
  if (permCount.count === 0) {
    const insertPerm = db.prepare(
      'INSERT INTO permissions (code, name, module, description) VALUES (?, ?, ?, ?)'
    );
    const permissions: [string, string, string, string][] = [
      // Dashboard
      ['dashboard:view', '查看仪表盘', 'dashboard', '查看仪表盘数据和图表'],
      // Users
      ['user:view', '查看用户', 'user', '查看用户列表和详情'],
      ['user:create', '创建用户', 'user', '创建新用户'],
      ['user:edit', '编辑用户', 'user', '编辑用户信息'],
      ['user:delete', '删除用户', 'user', '删除用户'],
      // Orders
      ['order:view', '查看订单', 'order', '查看订单列表和详情'],
      ['order:create', '创建订单', 'order', '创建新订单'],
      ['order:edit', '编辑订单', 'order', '修改订单状态'],
      ['order:delete', '删除订单', 'order', '删除订单'],
      // AI
      ['ai:chat', '使用AI对话', 'ai', '使用AI智能对话功能'],
      ['ai:sql', '使用Text-to-SQL', 'ai', '使用自然语言查询数据库'],
      ['ai:analysis', '使用AI分析', 'ai', '使用AI数据分析功能'],
      ['ai:rag', '使用RAG检索', 'ai', '使用文档检索功能'],
      // Data Analysis
      ['analysis:view', '查看数据分析', 'analysis', '查看数据分析页面'],
      ['analysis:export', '导出分析报告', 'analysis', '导出分析报告'],
      // Documents
      ['doc:view', '查看文档', 'document', '查看文档列表和内容'],
      ['doc:create', '创建文档', 'document', '创建新文档'],
      ['doc:edit', '编辑文档', 'document', '编辑文档内容'],
      ['doc:delete', '删除文档', 'document', '删除文档'],
      // Settings
      ['settings:view', '查看设置', 'settings', '查看系统设置'],
      ['settings:edit', '修改设置', 'settings', '修改系统设置'],
    ];
    for (const [code, name, module, description] of permissions) {
      insertPerm.run(code, name, module, description);
    }

    // Seed role_permissions
    const insertRolePerm = db.prepare(
      'INSERT INTO role_permissions (role, permission_code) VALUES (?, ?)'
    );

    // Admin: all permissions
    for (const [code] of permissions) {
      insertRolePerm.run('admin', code);
    }

    // Editor: most permissions except user management and settings edit
    const editorPerms = permissions
      .filter(([code]) => !['user:create', 'user:delete', 'settings:edit'].includes(code))
      .map(([code]) => code);
    for (const code of editorPerms) {
      insertRolePerm.run('editor', code);
    }

    // Viewer: read-only permissions
    const viewerPerms = [
      'dashboard:view', 'user:view', 'order:view', 'ai:chat',
      'analysis:view', 'doc:view', 'settings:view',
    ];
    for (const code of viewerPerms) {
      insertRolePerm.run('viewer', code);
    }

    console.log('[DB] Permissions seed data inserted');
  }

  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const hashedPassword = bcrypt.hashSync('123456', 10);
    const insertUser = db.prepare(
      'INSERT INTO users (username, password, email, role, status) VALUES (?, ?, ?, ?, ?)'
    );

    insertUser.run('admin', hashedPassword, 'admin@example.com', 'admin', 'active');
    insertUser.run('editor', bcrypt.hashSync('123456', 10), 'editor@example.com', 'editor', 'active');
    insertUser.run('viewer', bcrypt.hashSync('123456', 10), 'viewer@example.com', 'viewer', 'active');

    for (let i = 4; i <= 50; i++) {
      const roles = ['admin', 'editor', 'viewer'];
      const statuses = ['active', 'inactive'];
      insertUser.run(
        `user_${i}`,
        bcrypt.hashSync('123456', 10),
        `user_${i}@example.com`,
        roles[i % 3],
        statuses[i % 5 === 0 ? 1 : 0]
      );
    }

    const insertOrder = db.prepare(
      'INSERT INTO orders (user_id, product_name, amount, status) VALUES (?, ?, ?, ?)'
    );
    const products = ['智能助手Pro', '数据分析包', 'API调用包', '存储扩容', '企业版套餐'];
    const orderStatuses = ['pending', 'completed', 'cancelled', 'refunded'];
    for (let i = 1; i <= 100; i++) {
      insertOrder.run(
        Math.floor(Math.random() * 50) + 1,
        products[i % 5],
        (Math.random() * 1000 + 50).toFixed(2),
        orderStatuses[i % 4]
      );
    }

    const insertAnalytics = db.prepare(
      'INSERT INTO analytics (date, page_views, unique_visitors, bounce_rate, avg_duration, source) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const sources = ['搜索引擎', '直接访问', '邮件营销', '联盟广告', '视频广告'];
    for (let d = 30; d >= 0; d--) {
      const date = new Date(Date.now() - d * 86400000).toISOString().split('T')[0];
      for (const source of sources) {
        insertAnalytics.run(
          date,
          Math.floor(Math.random() * 5000) + 500,
          Math.floor(Math.random() * 2000) + 200,
          (Math.random() * 0.5 + 0.2).toFixed(2),
          (Math.random() * 300 + 60).toFixed(0),
          source
        );
      }
    }

    const insertDoc = db.prepare(
      'INSERT INTO documents (title, content, category) VALUES (?, ?, ?)'
    );
    const docs: [string, string, string][] = [
      ['运营规范手册', '本文档规定了平台日常运营的标准流程和注意事项...', '运营规范'],
      ['AI功能使用指南', '智能助手支持自然语言查询、Text-to-SQL、数据分析等功能...', '使用指南'],
      ['API接口文档', '本文档描述了平台所有RESTful API的请求和响应格式...', '技术文档'],
      ['数据安全策略', '平台采用JWT认证、API限流、数据加密等多重安全措施...', '安全策略'],
      ['新员工入职指南', '欢迎加入团队！本文档将帮助你快速了解平台功能...', '入职培训'],
    ];
    for (const [title, content, category] of docs) {
      insertDoc.run(title, content, category);
    }

    console.log('[DB] Seed data inserted successfully');
  }

  console.log('[DB] Database initialized');
}

import dotenv from 'dotenv';
dotenv.config();

export interface AppConfig {
  port: number;
  jwtSecret: string | Buffer;
  jwtExpiresIn: string;
  dbPath: string;
  aiGatewayUrl: string;
}

const config: AppConfig = {
  port: Number(process.env.PORT) || 3001,
  jwtSecret: process.env.JWT_SECRET || 'default-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  dbPath: process.env.DB_PATH || './data/database.sqlite',
  aiGatewayUrl: process.env.AI_GATEWAY_URL || 'http://localhost:8000',
};

export default config;

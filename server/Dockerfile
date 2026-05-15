# ============================================
# 后端 Node.js 服务
# ============================================

FROM node:20-alpine

RUN corepack enable && corepack prepare pnpm@10.25.0 --activate

WORKDIR /app

# 复制依赖文件
COPY package.json pnpm-lock.yaml ./

# 只安装生产依赖 + tsx（运行时需要）
RUN pnpm install --prod && pnpm add tsx

# 复制源码
COPY src/ ./src/
COPY tsconfig.json ./

# 创建数据目录
RUN mkdir -p /app/data

EXPOSE 3001

# 健康检查
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3001/api/health || exit 1

CMD ["npx", "tsx", "src/index.ts"]

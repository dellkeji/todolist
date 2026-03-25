# 阶段1：构建前端
FROM node:18-alpine AS builder

WORKDIR /app

# 安装 pnpm（更快）
RUN npm install -g pnpm

# 复制前端代码
COPY frontend/package.json frontend/pnpm-lock.yaml* ./
RUN cd frontend && pnpm install --frozen-lockfile

COPY frontend ./
RUN cd frontend && pnpm run build

# 阶段2：运行后端
FROM node:18-alpine

WORKDIR /app

# 安装 pnpm
RUN npm install -g pnpm

# 复制后端代码
COPY server/package.json server/pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile

# 复制构建好的前端
COPY --from=builder /app/frontend/dist ./frontend/dist

# 复制后端源码
COPY server/src ./server/src
COPY server/tsconfig.json ./server/

# 创建数据目录
RUN mkdir -p /app/server/data

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["sh", "-c", "cd server && npx ts-node-dev --respawn --transpile-only src/index.ts"]

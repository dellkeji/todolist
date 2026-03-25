#!/bin/bash

# TodoList 一键启动脚本 (Linux/Mac)
# 使用方法：./start.sh

echo "========================================"
echo "      TodoList 一键启动脚本"
echo "========================================"
echo ""

# 检查 Node.js
echo "检查 Node.js 环境..."
if ! command -v node &> /dev/null; then
    echo "错误: 未检测到 Node.js，请先安装 Node.js"
    exit 1
fi

node_version=$(node --version)
echo "Node.js 版本: $node_version"
echo ""

# 启动后端服务
echo "启动后端服务 (端口 3000)..."
cd "$(dirname "$0")/server"
npx ts-node-dev --respawn --transpile-only src/index.ts &
BACKEND_PID=$!

# 启动前端服务
echo "启动前端服务 (端口 5173)..."
cd "$(dirname "$0")/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "========================================"
echo "      服务启动中，请稍候..."
echo "========================================"
echo ""
echo "请在浏览器访问: http://localhost:5173"
echo ""
echo "提示: 两个服务会在后台运行"
echo "      按 Ctrl+C 停止服务"
echo ""

# 等待用户中断
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" SIGINT SIGTERM
wait

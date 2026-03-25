@echo off
chcp 65001 >nul
echo ========================================
echo       TodoList 一键启动脚本
echo ========================================
echo.

echo [1/4] 检查 Node.js 环境...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误: 未检测到 Node.js，请先安装
    pause
    exit /b 1
)
node --version
echo.

echo [2/4] 启动后端服务 (端口 3000)...
start "TodoList Backend" cmd /k "cd /d d:\项目\todolist\server && npx ts-node-dev --respawn --transpile-only src\index.ts"

echo [3/4] 启动前端服务 (端口 5173)...
start "TodoList Frontend" cmd /k "cd /d d:\项目\todolist\frontend && npm run dev"

echo [4/4] 等待服务启动...
timeout /t 8 /nobreak >nul

echo.
echo ========================================
echo   启动完成！
echo ========================================
echo.
echo 请在浏览器访问: http://localhost:5173
echo.
echo 提示: 两个命令窗口会保持运行
echo       关闭窗口即停止服务
echo.
pause

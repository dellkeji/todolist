# TodoList 一键启动脚本
$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "========================================" -ForegroundColor Yellow
Write-Host "      TodoList 一键启动脚本" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Yellow
Write-Host ""

Write-Host "检查 Node.js 环境..." -ForegroundColor Cyan
$nodeVersion = node --version 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "Node.js 版本: $nodeVersion" -ForegroundColor Green
} else {
    Write-Host "未检测到 Node.js" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "启动后端服务 (端口 3000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:/项目/todolist/server; npx ts-node-dev --respawn --transpile-only src/index.ts" -WindowStyle Normal

Write-Host "启动前端服务 (端口 5173)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:/项目/todolist/frontend; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "服务启动中，请稍候..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""
Write-Host "检查服务状态..." -ForegroundColor Cyan

$backendOk = $false
try {
    Invoke-WebRequest -Uri "http://localhost:3000/api/health" -UseBasicParsing -TimeoutSec 3 -ErrorAction SilentlyContinue | Out-Null
    if ($?) {
        Write-Host "后端服务已就绪 (http://localhost:3000)" -ForegroundColor Green
        $backendOk = $true
    }
} catch {}

if (-not $backendOk) {
    Write-Host "后端服务启动中..." -ForegroundColor Yellow
}

$frontendOk = $false
try {
    Invoke-WebRequest -Uri "http://localhost:5173" -UseBasicParsing -TimeoutSec 3 -ErrorAction SilentlyContinue | Out-Null
    if ($?) {
        Write-Host "前端服务已就绪 (http://localhost:5173)" -ForegroundColor Green
        $frontendOk = $true
    }
} catch {}

if (-not $frontendOk) {
    Write-Host "前端服务启动中..." -ForegroundColor Yellow
}

Write-Host ""
if ($backendOk -and $frontendOk) {
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "   TodoList 启动成功！" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "请在浏览器访问: http://localhost:5173" -ForegroundColor Cyan
} else {
    Write-Host "服务正在启动中，请稍等片刻刷新页面..." -ForegroundColor Yellow
}

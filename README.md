# TodoList 每日任务管理平台

一个本地运行的 Web 任务管理平台，支持 Markdown 编写、定时提醒和桌面通知。

![Vue 3](https://img.shields.io/badge/Vue-3-blue?logo=vue.js)
![Node.js](https://img.shields.io/badge/Node.js-18+-green?logo=node.js)
![SQLite](https://img.shields.io/badge/SQLite-3-brightgreen?logo=sqlite)

## 功能特性

### 📋 任务管理
- 按日期管理每日任务
- 支持 Markdown 格式编写任务内容
- 实时预览 Markdown 效果
- 一键标记任务完成状态

### ⏰ 定时提醒
| 提醒类型 | 默认时间 | 说明 |
|---------|---------|------|
| 早间提醒 | 09:30 | 提醒设置今日任务 |
| 晚间提醒 | 19:00 | 检查任务完成情况 |
| 自定义提醒 | 自定义 | 可添加任意时间的个人提醒 |

### 🔔 通知方式
- **Windows 桌面通知** - 系统弹窗提醒（默认开启）
- **企业微信群机器人** - Webhook 消息推送（可选）

### 💡 自定义提醒模板
内置常用提醒模板，一键添加：
- 🍜 点外卖 (10:40)
- 💧 喝水 (16:00)
- 🧘 站起来活动 (15:30)
- ☕ 下午茶 (14:30)
- 👀 护眼提醒 (11:00)
- 🌙 下班提醒 (18:00)

## 快速开始

### 本地运行

#### 方式一：一键启动（推荐）

```bash
# 双击运行 start.bat
# Windows
start.bat

# Linux/Mac
./start.sh
```

#### 方式二：手动启动

```bash
# 1. 安装依赖
cd server && npm install
cd ../frontend && npm install

# 2. 启动后端（终端1）
cd server
npx ts-node-dev --respawn --transpile-only src/index.ts

# 3. 启动前端（终端2）
cd frontend
npm run dev
```

服务启动后访问：http://localhost:5173

### Docker 运行

```bash
# 方式一：使用 docker-compose（推荐）
docker-compose up -d

# 方式二：手动构建
docker build -t todolist .
docker run -d -p 5173:5173 -p 3000:3000 todolist
```

访问地址：http://localhost:5173

## 项目结构

```
todolist/
├── frontend/                 # Vue 3 前端
│   ├── src/
│   │   ├── views/           # 页面组件
│   │   │   ├── TaskList.vue      # 任务列表页
│   │   │   ├── Reminders.vue     # 自定义提醒页
│   │   │   └── Settings.vue     # 设置页
│   │   ├── components/     # 公共组件
│   │   ├── api/            # API 请求
│   │   └── types/          # TypeScript 类型
│   └── package.json
│
├── server/                  # Node.js 后端
│   ├── src/
│   │   ├── routes/         # API 路由
│   │   │   ├── tasks.ts    # 任务 CRUD
│   │   │   ├── config.ts   # 配置管理
│   │   │   └── reminders.ts # 自定义提醒
│   │   ├── services/       # 业务逻辑
│   │   │   ├── scheduler.ts    # 定时任务
│   │   │   └── notification.ts # 通知服务
│   │   ├── db/             # 数据库
│   │   └── index.ts        # 入口文件
│   └── package.json
│
├── data/                   # SQLite 数据目录（运行时生成）
├── start.bat               # Windows 一键启动
├── docker-compose.yml      # Docker Compose 配置
├── Dockerfile              # Docker 镜像构建
└── README.md
```

## 配置说明

### 企业微信通知

1. 在企业微信群中添加群机器人
2. 复制机器人的 Webhook 地址
3. 在设置页面填写 Webhook URL 并开启企业微信通知

### 自定义提醒

1. 进入「提醒」页面
2. 点击「新增提醒」或使用快捷模板
3. 设置时间、重复日期（工作日/每天/周末）
4. 保存后自动生效

## 技术栈

| 层次 | 技术 |
|------|------|
| 前端 | Vue 3 + Vite + TypeScript + TailwindCSS |
| 后端 | Node.js + Express + TypeScript |
| 数据库 | SQLite (better-sqlite3) |
| 定时任务 | node-cron |
| 通知 | node-notifier + 企业微信 Webhook |

## 注意事项

- 桌面通知需要保持电脑开机
- 定时任务使用上海时区 (Asia/Shanghai)
- 数据存储在 `server/data/todolist.db`

## 开源协议

MIT License - 欢迎自由使用和修改！

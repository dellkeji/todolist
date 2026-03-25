import express from 'express'
import cors from 'cors'
import path from 'path'
import tasksRouter from './routes/tasks'
import configRouter from './routes/config'
import remindersRouter from './routes/reminders'
import backupRouter from './routes/backup'
import authRouter from './routes/auth'
import adminRouter from './routes/admin'
import { startScheduler } from './services/scheduler'
import './db'  // 初始化数据库

const app = express()
const PORT = process.env.PORT || 3000

// 中间件
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// API 路由
app.use('/api/auth', authRouter)
app.use('/api/tasks', tasksRouter)
app.use('/api/config', configRouter)
app.use('/api/reminders', remindersRouter)
app.use('/api/backup', backupRouter)
app.use('/api/admin', adminRouter)

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'TodoList 后端服务运行中', time: new Date().toISOString() })
})

// 生产环境：服务前端静态文件
const isProduction = process.env.NODE_ENV === 'production'
if (isProduction) {
  const frontendPath = path.join(__dirname, '../../frontend/dist')
  app.use(express.static(frontendPath))
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'))
  })
}

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 TodoList 后端服务启动成功`)
  console.log(`   API 地址: http://localhost:${PORT}/api`)
  console.log(`   健康检查: http://localhost:${PORT}/api/health`)

  // 启动定时任务
  startScheduler()
})

export default app

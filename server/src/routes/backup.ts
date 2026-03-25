import { Router, Request, Response } from 'express'
import db from '../db'
import { authenticateToken } from './auth'

const router = Router()

// 所有备份接口都需要认证
router.use(authenticateToken)

// 导出当前用户的所有数据
router.get('/export', (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    
    const tasks = db.prepare('SELECT * FROM tasks WHERE user_id = ?').all(userId)
    const config = db.prepare('SELECT * FROM user_config WHERE user_id = ?').get(userId)
    const reminders = db.prepare('SELECT * FROM reminders WHERE user_id = ?').all(userId)

    const data = {
      version: '2.0',
      exportTime: new Date().toISOString(),
      userId,
      tasks,
      config,
      reminders
    }

    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Content-Disposition', `attachment; filename="todolist-backup-${new Date().toISOString().slice(0, 10)}.json"`)
    res.json(data)
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// 导入数据（仅导入当前用户的数据）
router.post('/import', (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const { tasks, config, reminders } = req.body

    if (!tasks || !Array.isArray(tasks)) {
      res.status(400).json({ success: false, message: '无效的数据格式' })
      return
    }

    // 开启事务
    const importData = db.transaction(() => {
      // 清空并导入任务（仅当前用户）
      db.prepare('DELETE FROM tasks WHERE user_id = ?').run(userId)
      const insertTask = db.prepare('INSERT INTO tasks (user_id, title, content, date, completed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      for (const task of tasks) {
        insertTask.run(userId, task.title, task.content, task.date, task.completed, task.created_at, task.updated_at)
      }

      // 导入配置（仅当前用户）
      if (config) {
        const existing = db.prepare('SELECT id FROM user_config WHERE user_id = ?').get(userId)
        if (existing) {
          db.prepare(`
            UPDATE user_config SET
              webhook_url = COALESCE(?, webhook_url),
              morning_reminder = COALESCE(?, morning_reminder),
              evening_reminder = COALESCE(?, evening_reminder),
              enable_desktop_notify = COALESCE(?, enable_desktop_notify),
              enable_wecom_notify = COALESCE(?, enable_wecom_notify),
              updated_at = datetime('now', 'localtime')
            WHERE user_id = ?
          `).run(
            config.webhook_url ?? null,
            config.morning_reminder ?? null,
            config.evening_reminder ?? null,
            config.enable_desktop_notify !== undefined ? (config.enable_desktop_notify ? 1 : 0) : null,
            config.enable_wecom_notify !== undefined ? (config.enable_wecom_notify ? 1 : 0) : null,
            userId
          )
        } else {
          db.prepare(`
            INSERT INTO user_config (user_id, webhook_url, morning_reminder, evening_reminder, enable_desktop_notify, enable_wecom_notify)
            VALUES (?, ?, ?, ?, ?, ?)
          `).run(
            userId,
            config.webhook_url || '',
            config.morning_reminder || '09:30',
            config.evening_reminder || '19:00',
            config.enable_desktop_notify !== undefined ? (config.enable_desktop_notify ? 1 : 0) : 1,
            config.enable_wecom_notify !== undefined ? (config.enable_wecom_notify ? 1 : 0) : 0
          )
        }
      }

      // 导入提醒（仅当前用户）
      if (reminders && Array.isArray(reminders)) {
        db.prepare('DELETE FROM reminders WHERE user_id = ?').run(userId)
        const insertReminder = db.prepare('INSERT INTO reminders (user_id, title, message, time, days, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        for (const r of reminders) {
          insertReminder.run(userId, r.title, r.message, r.time, r.days, r.enabled, r.created_at)
        }
      }
    })

    importData()

    res.json({ success: true, message: '数据导入成功' })
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message })
  }
})

export default router

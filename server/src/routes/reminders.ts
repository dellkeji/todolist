import { Router, Request, Response } from 'express'
import db from '../db'
import { authenticateToken } from './auth'
import { reloadReminderSchedules } from '../services/scheduler'

const router = Router()

// 所有提醒接口都需要认证
router.use(authenticateToken)

// 获取当前用户的所有提醒
router.get('/', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const reminders = db.prepare(
    'SELECT * FROM reminders WHERE user_id = ? ORDER BY time ASC'
  ).all(userId)
  res.json({ success: true, data: reminders })
})

// 新增提醒
router.post('/', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { title, message, time, days } = req.body
  
  if (!title || !time) {
    res.status(400).json({ success: false, message: '标题和时间不能为空' })
    return
  }
  
  const result = db.prepare(
    'INSERT INTO reminders (user_id, title, message, time, days, enabled) VALUES (?, ?, ?, ?, ?, 1)'
  ).run(userId, title, message || '', time, days || '1,2,3,4,5,6,0')

  // 重新加载定时任务
  reloadReminderSchedules()

  res.json({ success: true, data: { id: result.lastInsertRowid, title, message, time, days, enabled: 1 } })
})

// 更新提醒
router.put('/:id', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { id } = req.params
  const { title, message, time, days, enabled } = req.body
  
  // 验证提醒属于当前用户
  const existing = db.prepare('SELECT id FROM reminders WHERE id = ? AND user_id = ?').get(id, userId)
  if (!existing) {
    return res.status(404).json({ success: false, message: '提醒不存在' })
  }
  
  db.prepare(
    'UPDATE reminders SET title=?, message=?, time=?, days=?, enabled=? WHERE id=? AND user_id=?'
  ).run(title, message || '', time, days || '1,2,3,4,5,6,0', enabled ? 1 : 0, id, userId)

  reloadReminderSchedules()
  res.json({ success: true, message: '提醒已更新' })
})

// 切换启用/禁用
router.patch('/:id/toggle', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { id } = req.params
  
  const reminder: any = db.prepare('SELECT * FROM reminders WHERE id = ? AND user_id = ?').get(id, userId)
  if (!reminder) {
    res.status(404).json({ success: false, message: '提醒不存在' })
    return
  }
  
  const newEnabled = reminder.enabled === 1 ? 0 : 1
  db.prepare('UPDATE reminders SET enabled=? WHERE id=? AND user_id=?').run(newEnabled, id, userId)

  reloadReminderSchedules()
  res.json({ success: true, data: { enabled: newEnabled } })
})

// 删除提醒
router.delete('/:id', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { id } = req.params
  
  // 验证提醒属于当前用户
  const existing = db.prepare('SELECT id FROM reminders WHERE id = ? AND user_id = ?').get(id, userId)
  if (!existing) {
    return res.status(404).json({ success: false, message: '提醒不存在' })
  }
  
  db.prepare('DELETE FROM reminders WHERE id=? AND user_id=?').run(id, userId)

  reloadReminderSchedules()
  res.json({ success: true, message: '提醒已删除' })
})

export default router

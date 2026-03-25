import { Router, Request, Response } from 'express'
import db from '../db'
import { authenticateToken } from './auth'

const router = Router()

// 所有配置接口都需要认证
router.use(authenticateToken)

// 获取当前用户的配置
router.get('/', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const config = db.prepare('SELECT * FROM user_config WHERE user_id = ?').get(userId) as any
  
  if (!config) {
    // 创建默认配置
    db.prepare(`
      INSERT INTO user_config (user_id, webhook_url, morning_reminder, evening_reminder, enable_desktop_notify, enable_wecom_notify)
      VALUES (?, '', '09:30', '19:00', 1, 0)
    `).run(userId)
    
    return res.json({
      success: true,
      data: {
        webhook_url: '',
        morning_reminder: '09:30',
        evening_reminder: '19:00',
        enable_desktop_notify: 'true',
        enable_wecom_notify: 'false'
      }
    })
  }
  
  res.json({
    success: true,
    data: {
      webhook_url: config.webhook_url || '',
      morning_reminder: config.morning_reminder || '09:30',
      evening_reminder: config.evening_reminder || '19:00',
      enable_desktop_notify: config.enable_desktop_notify ? 'true' : 'false',
      enable_wecom_notify: config.enable_wecom_notify ? 'true' : 'false'
    }
  })
})

// 更新单个配置
router.put('/:key', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { key } = req.params
  const { value } = req.body
  
  const allowedKeys = ['webhook_url', 'morning_reminder', 'evening_reminder', 'enable_desktop_notify', 'enable_wecom_notify']
  
  if (!allowedKeys.includes(key)) {
    return res.status(400).json({ success: false, message: '无效的配置项' })
  }
  
  // 确保用户配置存在
  const existing = db.prepare('SELECT id FROM user_config WHERE user_id = ?').get(userId)
  if (!existing) {
    db.prepare(`
      INSERT INTO user_config (user_id, webhook_url, morning_reminder, evening_reminder, enable_desktop_notify, enable_wecom_notify)
      VALUES (?, '', '09:30', '19:00', 1, 0)
    `).run(userId)
  }
  
  // 更新配置
  const column = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
  const isBoolean = key.startsWith('enable_')
  const dbValue = isBoolean ? (value === 'true' || value === true ? 1 : 0) : value
  
  db.prepare(`UPDATE user_config SET ${column} = ?, updated_at = datetime('now', 'localtime') WHERE user_id = ?`)
    .run(dbValue, userId)
  
  res.json({ success: true, message: '配置已更新' })
})

// 批量更新配置
router.post('/batch', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const configs: Record<string, string> = req.body
  
  // 确保用户配置存在
  const existing = db.prepare('SELECT id FROM user_config WHERE user_id = ?').get(userId)
  if (!existing) {
    db.prepare(`
      INSERT INTO user_config (user_id, webhook_url, morning_reminder, evening_reminder, enable_desktop_notify, enable_wecom_notify)
      VALUES (?, '', '09:30', '19:00', 1, 0)
    `).run(userId)
  }
  
  const allowedKeys = ['webhook_url', 'morning_reminder', 'evening_reminder', 'enable_desktop_notify', 'enable_wecom_notify']
  
  const update = db.prepare(`
    UPDATE user_config 
    SET webhook_url = COALESCE(?, webhook_url),
        morning_reminder = COALESCE(?, morning_reminder),
        evening_reminder = COALESCE(?, evening_reminder),
        enable_desktop_notify = COALESCE(?, enable_desktop_notify),
        enable_wecom_notify = COALESCE(?, enable_wecom_notify),
        updated_at = datetime('now', 'localtime')
    WHERE user_id = ?
  `)
  
  update.run(
    configs.webhook_url ?? null,
    configs.morning_reminder ?? null,
    configs.evening_reminder ?? null,
    configs.enable_desktop_notify !== undefined ? (configs.enable_desktop_notify === 'true' || configs.enable_desktop_notify === true ? 1 : 0) : null,
    configs.enable_wecom_notify !== undefined ? (configs.enable_wecom_notify === 'true' || configs.enable_wecom_notify === true ? 1 : 0) : null,
    userId
  )
  
  res.json({ success: true, message: '配置批量更新成功' })
})

// 手动触发提醒测试
router.post('/test-reminder', async (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { type } = req.body  // 'morning' | 'evening'
  
  try {
    const { sendMorningReminder, sendEveningReminder } = await import('../services/scheduler')
    
    // 传入 userId 进行用户特定的提醒
    if (type === 'morning') {
      await sendMorningReminder(userId)
    } else {
      await sendEveningReminder(userId)
    }
    
    res.json({ success: true, message: '提醒已发送' })
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message })
  }
})

export default router

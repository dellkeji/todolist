import cron from 'node-cron'
import db from '../db'
import { sendDesktopNotification, sendWeComNotification } from './notification'

// 存储所有自定义提醒的 cron 任务，方便重载时销毁
const reminderJobs: Map<number, cron.ScheduledTask> = new Map()

// 获取用户配置值
function getUserConfig(userId: number, key: string): string {
  const row: any = db.prepare(`SELECT ${key} FROM user_config WHERE user_id = ?`).get(userId)
  return row ? row[key] : ''
}

// 获取用户配置布尔值
function getUserConfigBoolean(userId: number, key: string, defaultValue: boolean = false): boolean {
  const value = getUserConfig(userId, key)
  if (value === '' || value === undefined || value === null) return defaultValue
  return value === 'true' || value === 1 || value === true
}

// 获取今日日期
function getTodayDate(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// 统一发送通知（根据配置选择通知方式）
async function sendNotifyToUser(userId: number, title: string, message: string): Promise<void> {
  // 获取用户配置
  const enableDesktop = getUserConfigBoolean(userId, 'enable_desktop_notify', true)
  const enableWeCom = getUserConfigBoolean(userId, 'enable_wecom_notify', false)
  const webhookUrl = getUserConfig(userId, 'webhook_url')

  if (enableDesktop) {
    sendDesktopNotification({ title, message })
  }

  if (enableWeCom && webhookUrl) {
    await sendWeComNotification(webhookUrl, { title, message })
  }
}

// 早上提醒 - 设置今日任务
export async function sendMorningReminder(userId?: number): Promise<void> {
  // 如果没有指定 userId，则为定时任务模式，需要给所有启用的用户发送
  if (userId === undefined) {
    // 获取所有启用了桌面通知或企业微信通知的用户
    const users: any[] = db.prepare(`
      SELECT user_id FROM user_config 
      WHERE enable_desktop_notify = 1 OR enable_wecom_notify = 1
    `).all() as any[]
    
    for (const user of users) {
      await sendMorningReminder(user.user_id)
    }
    return
  }

  const today = getTodayDate()
  const tasks: any[] = db.prepare('SELECT * FROM tasks WHERE user_id = ? AND date = ?').all(userId, today) as any[]

  let title = '🌅 早安！设置今日任务'
  let message = ''

  if (tasks.length === 0) {
    message = '今天还没有设置任何任务，快去规划一下吧！'
  } else {
    message = `今日已有 ${tasks.length} 个任务待完成`
  }

  await sendNotifyToUser(userId, title, message)
}

// 晚上提醒 - 检查完成情况
export async function sendEveningReminder(userId?: number): Promise<void> {
  // 如果没有指定 userId，则为定时任务模式，需要给所有启用的用户发送
  if (userId === undefined) {
    // 获取所有启用了桌面通知或企业微信通知的用户
    const users: any[] = db.prepare(`
      SELECT user_id FROM user_config 
      WHERE enable_desktop_notify = 1 OR enable_wecom_notify = 1
    `).all() as any[]
    
    for (const user of users) {
      await sendEveningReminder(user.user_id)
    }
    return
  }

  const today = getTodayDate()
  const tasks: any[] = db.prepare('SELECT * FROM tasks WHERE user_id = ? AND date = ?').all(userId, today) as any[]

  const completedTasks = tasks.filter(t => t.completed === 1)
  const uncompletedTasks = tasks.filter(t => t.completed === 0)

  let title = ''
  let message = ''

  if (tasks.length === 0) {
    title = '🌆 晚间提醒'
    message = '今天还没有设置任何任务，记得规划明天的工作哦！'
  } else if (uncompletedTasks.length > 0) {
    title = '⚠️ 还有任务未完成！'
    message = `今日完成进度: ${completedTasks.length}/${tasks.length}，还有 ${uncompletedTasks.length} 个任务未完成`
  } else {
    title = '🎉 今日任务全部完成！'
    message = `太棒了！今日 ${tasks.length} 个任务全部完成！`
  }

  await sendNotifyToUser(userId, title, message)
}

// 加载并注册所有自定义提醒的定时任务
export function reloadReminderSchedules(): void {
  // 先销毁已有的自定义提醒任务
  reminderJobs.forEach(job => job.stop())
  reminderJobs.clear()

  // 从数据库加载所有已启用的自定义提醒
  const reminders: any[] = db.prepare('SELECT * FROM reminders WHERE enabled = 1').all() as any[]

  for (const reminder of reminders) {
    try {
      const [hour, minute] = reminder.time.split(':')
      // days 格式: "1,2,3,4,5,6,0"，0=周日，1=周一...6=周六
      const days = reminder.days || '1,2,3,4,5,6,0'
      const cronExpr = `${minute} ${hour} * * ${days}`

      const job = cron.schedule(cronExpr, async () => {
        console.log(`⏰ 触发自定义提醒: ${reminder.title}`)
        // 获取该提醒所属用户的配置
        const userId = reminder.user_id
        const enableDesktop = getUserConfigBoolean(userId, 'enable_desktop_notify', true)
        const enableWeCom = getUserConfigBoolean(userId, 'enable_wecom_notify', false)
        const webhookUrl = getUserConfig(userId, 'webhook_url')
        
        if (enableDesktop) {
          sendDesktopNotification({ title: reminder.title, message: reminder.message || '' })
        }
        if (enableWeCom && webhookUrl) {
          await sendWeComNotification(webhookUrl, { title: reminder.title, message: reminder.message || '' })
        }
      }, { timezone: 'Asia/Shanghai' })

      reminderJobs.set(reminder.id, job)
      console.log(`📌 已注册提醒: [${reminder.time}] ${reminder.title} (cron: ${cronExpr})`)
    } catch (err) {
      console.error(`注册提醒失败 id=${reminder.id}:`, err)
    }
  }

  console.log(`✅ 自定义提醒加载完成，共 ${reminderJobs.size} 条`)
}

// 启动所有定时任务
export function startScheduler(): void {
  // 每天早上 9:30
  cron.schedule('30 9 * * *', async () => {
    console.log('⏰ 触发早间提醒...')
    await sendMorningReminder()
  }, { timezone: 'Asia/Shanghai' })

  // 每天晚上 19:00
  cron.schedule('0 19 * * *', async () => {
    console.log('⏰ 触发晚间提醒...')
    await sendEveningReminder()
  }, { timezone: 'Asia/Shanghai' })

  // 加载自定义提醒
  reloadReminderSchedules()

  console.log('✅ 定时任务已启动 (09:30 早间提醒 | 19:00 晚间检查 | 自定义提醒)')
}

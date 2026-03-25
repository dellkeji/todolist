import { Router, Request, Response } from 'express'
import db from '../db'
import { authenticateToken } from './auth'
import { CreateTaskDto, UpdateTaskDto } from '../types'

const router = Router()

// 所有任务接口都需要认证
router.use(authenticateToken)

// 获取指定日期的任务列表
router.get('/', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { date } = req.query
  
  if (!date) {
    const tasks = db.prepare(
      'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC'
    ).all(userId)
    return res.json({ success: true, data: tasks })
  }
  
  const tasks = db.prepare(
    'SELECT * FROM tasks WHERE user_id = ? AND date = ? ORDER BY created_at ASC'
  ).all(userId, date as string)
  
  res.json({ success: true, data: tasks })
})

// 获取单个任务
router.get('/:id', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, userId)
  
  if (!task) {
    return res.status(404).json({ success: false, message: '任务不存在' })
  }
  
  res.json({ success: true, data: task })
})

// 创建任务
router.post('/', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { title, content, date }: CreateTaskDto = req.body
  
  if (!title || !date) {
    return res.status(400).json({ success: false, message: '标题和日期不能为空' })
  }
  
  const result = db.prepare(
    'INSERT INTO tasks (user_id, title, content, date) VALUES (?, ?, ?, ?)'
  ).run(userId, title, content || '', date)

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid)
  res.status(201).json({ success: true, data: task })
})

// 更新任务
router.put('/:id', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { title, content, completed }: UpdateTaskDto = req.body
  
  const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, userId)
  
  if (!task) {
    return res.status(404).json({ success: false, message: '任务不存在' })
  }
  
  db.prepare(`
    UPDATE tasks SET
      title = COALESCE(?, title),
      content = COALESCE(?, content),
      completed = COALESCE(?, completed),
      updated_at = datetime('now', 'localtime')
    WHERE id = ? AND user_id = ?
  `).run(
    title !== undefined ? title : null,
    content !== undefined ? content : null,
    completed !== undefined ? completed : null,
    req.params.id,
    userId
  )
  
  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id)
  res.json({ success: true, data: updated })
})

// 切换完成状态
router.patch('/:id/toggle', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const task: any = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, userId)
  
  if (!task) {
    return res.status(404).json({ success: false, message: '任务不存在' })
  }
  
  db.prepare(`
    UPDATE tasks SET completed = ?, updated_at = datetime('now', 'localtime') 
    WHERE id = ? AND user_id = ?
  `).run(task.completed ? 0 : 1, req.params.id, userId)
  
  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id)
  res.json({ success: true, data: updated })
})

// 删除任务
router.delete('/:id', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, userId)
  
  if (!task) {
    return res.status(404).json({ success: false, message: '任务不存在' })
  }
  
  db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(req.params.id, userId)
  res.json({ success: true, message: '删除成功' })
})

// 获取统计信息（当天完成情况）
router.get('/stats/:date', (req: Request, res: Response) => {
  const userId = (req as any).userId
  const { date } = req.params
  
  const total: any = db.prepare(
    'SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND date = ?'
  ).get(userId, date)
  
  const completed: any = db.prepare(
    'SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND date = ? AND completed = 1'
  ).get(userId, date)
  
  res.json({
    success: true,
    data: {
      total: total.count,
      completed: completed.count,
      uncompleted: total.count - completed.count
    }
  })
})

export default router

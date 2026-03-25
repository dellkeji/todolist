import { Router } from 'express'
import { authenticateToken, requireAdmin } from './auth'
import db from '../db'
import { getLDAPConfig, updateLDAPConfig } from '../services/ldap'
import { getWeComConfig, updateWeComConfig } from '../services/wecom'

const router = Router()

// 所有接口都需要管理员权限
router.use(authenticateToken)
router.use(requireAdmin)

// ========== 用户管理 ==========

// 获取所有用户列表
router.get('/users', (req, res) => {
  try {
    const users = db.prepare(`
      SELECT id, username, email, display_name, avatar, role, auth_type, status, last_login_at, created_at
      FROM users
      ORDER BY created_at DESC
    `).all() as any[]

    res.json({
      success: true,
      data: users.map(u => ({
        id: u.id,
        username: u.username,
        email: u.email,
        displayName: u.display_name,
        avatar: u.avatar,
        role: u.role,
        authType: u.auth_type,
        status: u.status,
        lastLoginAt: u.last_login_at,
        createdAt: u.created_at
      }))
    })
  } catch (error) {
    console.error('获取用户列表失败:', error)
    res.status(500).json({ success: false, message: '获取用户列表失败' })
  }
})

// 获取单个用户详情
router.get('/users/:id', (req, res) => {
  try {
    const userId = req.params.id
    const user = db.prepare(`
      SELECT id, username, email, display_name, avatar, role, auth_type, status, last_login_at, created_at
      FROM users WHERE id = ?
    `).get(userId) as any

    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' })
    }

    // 获取用户任务统计
    const taskStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
      FROM tasks WHERE user_id = ?
    `).get(userId) as any

    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name,
        avatar: user.avatar,
        role: user.role,
        authType: user.auth_type,
        status: user.status,
        lastLoginAt: user.last_login_at,
        createdAt: user.created_at,
        stats: {
          totalTasks: taskStats?.total || 0,
          completedTasks: taskStats?.completed || 0
        }
      }
    })
  } catch (error) {
    console.error('获取用户详情失败:', error)
    res.status(500).json({ success: false, message: '获取用户详情失败' })
  }
})

// 更新用户角色
router.patch('/users/:id/role', (req, res) => {
  try {
    const userId = req.params.id
    const { role } = req.body

    if (!role || !['admin', 'user'].includes(role)) {
      return res.status(400).json({ success: false, message: '无效的角色' })
    }

    // 不能修改自己的角色
    if (Number(userId) === Number((req as any).userId)) {
      return res.status(400).json({ success: false, message: '不能修改自己的角色' })
    }

    db.prepare("UPDATE users SET role = ?, updated_at = datetime('now', 'localtime') WHERE id = ?")
      .run(role, userId)

    res.json({ success: true, message: '角色更新成功' })
  } catch (error) {
    console.error('更新角色失败:', error)
    res.status(500).json({ success: false, message: '更新角色失败' })
  }
})

// 禁用/启用用户
router.patch('/users/:id/status', (req, res) => {
  try {
    const userId = req.params.id
    const { status } = req.body

    if (!status || !['active', 'disabled'].includes(status)) {
      return res.status(400).json({ success: false, message: '无效的状态' })
    }

    // 不能禁用自己
    if (Number(userId) === Number((req as any).userId)) {
      return res.status(400).json({ success: false, message: '不能禁用自己' })
    }

    db.prepare("UPDATE users SET status = ?, updated_at = datetime('now', 'localtime') WHERE id = ?")
      .run(status, userId)

    res.json({ success: true, message: status === 'disabled' ? '用户已禁用' : '用户已启用' })
  } catch (error) {
    console.error('更新用户状态失败:', error)
    res.status(500).json({ success: false, message: '更新用户状态失败' })
  }
})

// 删除用户
router.delete('/users/:id', (req, res) => {
  try {
    const userId = req.params.id

    // 不能删除自己
    if (Number(userId) === Number((req as any).userId)) {
      return res.status(400).json({ success: false, message: '不能删除自己' })
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(userId)

    res.json({ success: true, message: '用户已删除' })
  } catch (error) {
    console.error('删除用户失败:', error)
    res.status(500).json({ success: false, message: '删除用户失败' })
  }
})

// ========== 系统配置 ==========

// 获取所有系统配置
router.get('/config', (req, res) => {
  try {
    const configs = db.prepare('SELECT key, value, description FROM system_config').all() as any[]
    const configMap: Record<string, any> = {}

    for (const c of configs) {
      // 敏感字段不返回真实值
      if (c.key.includes('password') || c.key.includes('secret')) {
        configMap[c.key] = c.value ? '********' : ''
      } else {
        configMap[c.key] = c.value
      }
    }

    res.json({ success: true, data: configMap })
  } catch (error) {
    console.error('获取系统配置失败:', error)
    res.status(500).json({ success: false, message: '获取系统配置失败' })
  }
})

// 更新系统配置
router.put('/config', (req, res) => {
  try {
    const configs = req.body

    const allowedKeys = [
      'allow_register', 'default_auth_type',
      'ldap_enabled', 'ldap_server_url', 'ldap_bind_dn', 'ldap_bind_password',
      'ldap_user_base_dn', 'ldap_user_filter', 'ldap_username_attribute',
      'ldap_display_name_attribute', 'ldap_email_attribute',
      'wecom_enabled', 'wecom_corpid', 'wecom_agentid', 'wecom_secret', 'wecom_redirect_uri',
      'sso_enabled', 'sso_login_url', 'sso_callback_url'
    ]

    const stmt = db.prepare("UPDATE system_config SET value = ?, updated_at = datetime('now', 'localtime') WHERE key = ?")

    for (const [key, value] of Object.entries(configs)) {
      if (allowedKeys.includes(key)) {
        stmt.run(value, key)
      }
    }

    res.json({ success: true, message: '配置已更新' })
  } catch (error) {
    console.error('更新系统配置失败:', error)
    res.status(500).json({ success: false, message: '更新系统配置失败' })
  }
})

// 获取LDAP配置
router.get('/config/ldap', (req, res) => {
  try {
    const config = getLDAPConfig()
    res.json({ success: true, data: config })
  } catch (error) {
    console.error('获取LDAP配置失败:', error)
    res.status(500).json({ success: false, message: '获取LDAP配置失败' })
  }
})

// 更新LDAP配置
router.put('/config/ldap', (req, res) => {
  try {
    const result = updateLDAPConfig(req.body)
    res.json(result)
  } catch (error) {
    console.error('更新LDAP配置失败:', error)
    res.status(500).json({ success: false, message: '更新LDAP配置失败' })
  }
})

// 测试LDAP连接
router.post('/config/ldap/test', async (req, res) => {
  try {
    const { serverUrl, bindDN, bindPassword } = req.body

    if (!serverUrl) {
      return res.status(400).json({ success: false, message: '服务器地址不能为空' })
    }

    // 尝试连接LDAP服务器
    const { Client } = await import('ldapts')
    const client = new Client({ url: serverUrl, timeout: 5000 })

    try {
      if (bindDN && bindPassword) {
        await client.bind(bindDN, bindPassword)
      } else {
        // 匿名绑定
        await client.bind('', '')
      }
      await client.unbind()
      res.json({ success: true, message: 'LDAP连接成功' })
    } catch (err: any) {
      res.status(400).json({ success: false, message: 'LDAP连接失败: ' + err.message })
    }
  } catch (error) {
    console.error('测试LDAP连接失败:', error)
    res.status(500).json({ success: false, message: '测试LDAP连接失败' })
  }
})

// 获取企业微信配置
router.get('/config/wecom', (req, res) => {
  try {
    const config = getWeComConfig()
    res.json({ success: true, data: config })
  } catch (error) {
    console.error('获取企业微信配置失败:', error)
    res.status(500).json({ success: false, message: '获取企业微信配置失败' })
  }
})

// 更新企业微信配置
router.put('/config/wecom', (req, res) => {
  try {
    const result = updateWeComConfig(req.body)
    res.json(result)
  } catch (error) {
    console.error('更新企业微信配置失败:', error)
    res.status(500).json({ success: false, message: '更新企业微信配置失败' })
  }
})

// ========== 统计信息 ==========

// 获取系统统计
router.get('/stats', (req, res) => {
  try {
    // 用户统计
    const userStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admins,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN auth_type = 'local' THEN 1 ELSE 0 END) as local_users,
        SUM(CASE WHEN auth_type = 'ldap' THEN 1 ELSE 0 END) as ldap_users,
        SUM(CASE WHEN auth_type = 'wecom' THEN 1 ELSE 0 END) as wecom_users
      FROM users
    `).get() as any

    // 任务统计
    const taskStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
      FROM tasks
    `).get() as any

    // 今日活跃
    const today = new Date().toISOString().split('T')[0]
    const todayActive = db.prepare(`
      SELECT COUNT(DISTINCT user_id) as count
      FROM tasks
      WHERE date = ?
    `).get(today) as any

    res.json({
      success: true,
      data: {
        users: {
          total: userStats?.total || 0,
          admins: userStats?.admins || 0,
          active: userStats?.active || 0,
          byAuthType: {
            local: userStats?.local_users || 0,
            ldap: userStats?.ldap_users || 0,
            wecom: userStats?.wecom_users || 0
          }
        },
        tasks: {
          total: taskStats?.total || 0,
          completed: taskStats?.completed || 0
        },
        todayActive: todayActive?.count || 0
      }
    })
  } catch (error) {
    console.error('获取统计信息失败:', error)
    res.status(500).json({ success: false, message: '获取统计信息失败' })
  }
})

export default router

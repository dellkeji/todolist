import { Router } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import db from '../db'
import { authenticateWithLDAP } from '../services/ldap'
import { getWeComConfig, getUserInfoByCode, getWeComLoginUrl } from '../services/wecom'

const router = Router()

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'
const JWT_EXPIRES_IN = '7d' // 7天有效期

// 密码加密强度
const SALT_ROUNDS = 10

// 注册接口
router.post('/register', async (req, res) => {
  try {
    const { username, password, email, displayName } = req.body

    if (!username || !password) {
      return res.status(400).json({ success: false, message: '用户名和密码不能为空' })
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: '密码长度至少6位' })
    }

    // 检查是否允许注册
    const allowRegister = db.prepare("SELECT value FROM system_config WHERE key = 'allow_register'").get() as any
    if (allowRegister && allowRegister.value === 'false') {
      return res.status(403).json({ success: false, message: '当前不允许新用户注册' })
    }

    // 检查用户名是否已存在
    const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username)
    if (existingUser) {
      return res.status(409).json({ success: false, message: '用户名已存在' })
    }

    // 加密密码
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

    // 创建用户
    const result = db.prepare(`
      INSERT INTO users (username, password_hash, email, display_name, auth_type, role)
      VALUES (?, ?, ?, ?, 'local', 'user')
    `).run(username, passwordHash, email || null, displayName || username)

    const userId = result.lastInsertRowid

    // 创建默认用户配置
    db.prepare(`
      INSERT INTO user_config (user_id, webhook_url, morning_reminder, evening_reminder, enable_desktop_notify, enable_wecom_notify)
      VALUES (?, '', '09:30', '19:00', 1, 0)
    `).run(userId)

    // 生成 JWT Token
    const token = jwt.sign(
      { userId: Number(userId), username, authType: 'local', role: 'user' },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    res.json({
      success: true,
      message: '注册成功',
      data: {
        token,
        user: {
          id: Number(userId),
          username,
          email: email || null,
          displayName: displayName || username,
          role: 'user'
        }
      }
    })
  } catch (error) {
    console.error('注册失败:', error)
    res.status(500).json({ success: false, message: '注册失败，请重试' })
  }
})

// 本地登录接口
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({ success: false, message: '用户名和密码不能为空' })
    }

    // 查找用户
    const user = db.prepare(`
      SELECT id, username, password_hash, email, display_name, auth_type, role, status, auth_provider_id
      FROM users WHERE username = ?
    `).get(username) as any

    if (!user) {
      return res.status(401).json({ success: false, message: '用户名或密码错误' })
    }

    // 检查账号状态
    if (user.status === 'disabled') {
      return res.status(403).json({ success: false, message: '账号已被禁用' })
    }

    // 验证密码（仅本地账号）
    if (user.auth_type === 'local') {
      const validPassword = await bcrypt.compare(password, user.password_hash)
      if (!validPassword) {
        return res.status(401).json({ success: false, message: '用户名或密码错误' })
      }
    } else {
      // LDAP/企微/SSO 账号不能通过密码登录
      return res.status(400).json({ 
        success: false, 
        message: `此账号使用 ${user.auth_type} 登录，请使用对应的登录方式` 
      })
    }

    // 更新最后登录时间
    db.prepare(`UPDATE users SET last_login_at = datetime('now', 'localtime') WHERE id = ?`).run(user.id)

    // 生成 JWT Token
    const token = jwt.sign(
      { userId: Number(user.id), username: user.username, authType: user.auth_type, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          displayName: user.display_name || user.username,
          authType: user.auth_type,
          role: user.role
        }
      }
    })
  } catch (error) {
    console.error('登录失败:', error)
    res.status(500).json({ success: false, message: '登录失败，请重试' })
  }
})

// LDAP登录接口
router.post('/login/ldap', async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({ success: false, message: '用户名和密码不能为空' })
    }

    // LDAP认证
    const ldapResult = await authenticateWithLDAP(username, password)
    if (!ldapResult.success) {
      return res.status(401).json({ success: false, message: ldapResult.message })
    }

    const ldapUser = ldapResult.user!

    // 查找或创建本地用户
    let user = db.prepare('SELECT * FROM users WHERE username = ? AND auth_type = ?').get(username, 'ldap') as any

    if (!user) {
      // 创建新用户
      const result = db.prepare(`
        INSERT INTO users (username, password_hash, email, display_name, auth_type, role, auth_provider_id)
        VALUES (?, '', ?, ?, 'ldap', 'user', ?)
      `).run(username, ldapUser.email, ldapUser.displayName, username)

      const userId = result.lastInsertRowid

      // 创建默认用户配置
      db.prepare(`
        INSERT INTO user_config (user_id, webhook_url, morning_reminder, evening_reminder, enable_desktop_notify, enable_wecom_notify)
        VALUES (?, '', '09:30', '19:00', 1, 0)
      `).run(userId)

      user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId)
    }

    // 检查账号状态
    if (user.status === 'disabled') {
      return res.status(403).json({ success: false, message: '账号已被禁用' })
    }

    // 更新最后登录时间
    db.prepare(`UPDATE users SET last_login_at = datetime('now', 'localtime') WHERE id = ?`).run(user.id)

    // 生成 JWT Token
    const token = jwt.sign(
      { userId: Number(user.id), username: user.username, authType: 'ldap', role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    res.json({
      success: true,
      message: 'LDAP登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          displayName: user.display_name || user.username,
          authType: 'ldap',
          role: user.role
        }
      }
    })
  } catch (error) {
    console.error('LDAP登录失败:', error)
    res.status(500).json({ success: false, message: 'LDAP登录失败' })
  }
})

// 获取企业微信登录URL
router.get('/login/wecom/url', (req, res) => {
  const config = getWeComConfig()
  if (!config.enabled) {
    return res.status(403).json({ success: false, message: '企业微信登录未启用' })
  }

  const url = getWeComLoginUrl(req.query.state as string || '')
  if (!url) {
    return res.status(500).json({ success: false, message: '企业微信配置不完整' })
  }

  res.json({ success: true, data: { url } })
})

// 企业微信登录回调
router.post('/login/wecom/callback', async (req, res) => {
  try {
    const { code } = req.body

    if (!code) {
      return res.status(400).json({ success: false, message: '缺少授权码' })
    }

    // 获取企业微信用户信息
    const wecomResult = await getUserInfoByCode(code)
    if (!wecomResult.success) {
      return res.status(401).json({ success: false, message: wecomResult.message })
    }

    const wecomUser = wecomResult.user!

    // 查找或创建本地用户
    let user = db.prepare('SELECT * FROM users WHERE auth_provider_id = ? AND auth_type = ?').get(wecomUser.userId, 'wecom') as any

    if (!user) {
      // 创建新用户
      const result = db.prepare(`
        INSERT INTO users (username, password_hash, email, display_name, auth_type, role, auth_provider_id, avatar)
        VALUES (?, '', ?, ?, 'wecom', 'user', ?, ?)
      `).run(wecomUser.username, wecomUser.email, wecomUser.displayName, wecomUser.userId, wecomUser.avatar || null)

      const userId = result.lastInsertRowid

      // 创建默认用户配置
      db.prepare(`
        INSERT INTO user_config (user_id, webhook_url, morning_reminder, evening_reminder, enable_desktop_notify, enable_wecom_notify)
        VALUES (?, '', '09:30', '19:00', 1, 0)
      `).run(userId)

      user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId)
    }

    // 检查账号状态
    if (user.status === 'disabled') {
      return res.status(403).json({ success: false, message: '账号已被禁用' })
    }

    // 更新最后登录时间
    db.prepare(`UPDATE users SET last_login_at = datetime('now', 'localtime') WHERE id = ?`).run(user.id)

    // 生成 JWT Token
    const token = jwt.sign(
      { userId: Number(user.id), username: user.username, authType: 'wecom', role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    res.json({
      success: true,
      message: '企业微信登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          displayName: user.display_name || user.username,
          authType: 'wecom',
          role: user.role,
          avatar: user.avatar
        }
      }
    })
  } catch (error) {
    console.error('企业微信登录失败:', error)
    res.status(500).json({ success: false, message: '企业微信登录失败' })
  }
})

// 获取登录方式配置
router.get('/login-methods', (req, res) => {
  const ldapEnabled = db.prepare("SELECT value FROM system_config WHERE key = 'ldap_enabled'").get() as any
  const wecomEnabled = db.prepare("SELECT value FROM system_config WHERE key = 'wecom_enabled'").get() as any
  const ssoEnabled = db.prepare("SELECT value FROM system_config WHERE key = 'sso_enabled'").get() as any
  const allowRegister = db.prepare("SELECT value FROM system_config WHERE key = 'allow_register'").get() as any
  const defaultAuthType = db.prepare("SELECT value FROM system_config WHERE key = 'default_auth_type'").get() as any

  res.json({
    success: true,
    data: {
      local: { enabled: true },
      ldap: { enabled: ldapEnabled?.value === 'true' },
      wecom: { enabled: wecomEnabled?.value === 'true' },
      sso: { enabled: ssoEnabled?.value === 'true' },
      allowRegister: allowRegister?.value !== 'false',
      defaultAuthType: defaultAuthType?.value || 'local'
    }
  })
})

// 获取当前用户信息
router.get('/me', authenticateToken, (req, res) => {
  try {
    const userId = (req as any).userId
    const user = db.prepare(`
      SELECT id, username, email, display_name, avatar, auth_type, role, status, last_login_at, created_at
      FROM users WHERE id = ?
    `).get(userId) as any

    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' })
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name || user.username,
        avatar: user.avatar,
        authType: user.auth_type,
        role: user.role,
        status: user.status,
        lastLoginAt: user.last_login_at,
        createdAt: user.created_at
      }
    })
  } catch (error) {
    console.error('获取用户信息失败:', error)
    res.status(500).json({ success: false, message: '获取用户信息失败' })
  }
})

// 修改密码
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId
    const { oldPassword, newPassword } = req.body

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ success: false, message: '请输入旧密码和新密码' })
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: '新密码长度至少6位' })
    }

    // 获取用户
    const user = db.prepare('SELECT password_hash, auth_type FROM users WHERE id = ?').get(userId) as any

    if (!user || user.auth_type !== 'local') {
      return res.status(400).json({ success: false, message: '无法修改密码' })
    }

    // 验证旧密码
    const validPassword = await bcrypt.compare(oldPassword, user.password_hash)
    if (!validPassword) {
      return res.status(401).json({ success: false, message: '旧密码错误' })
    }

    // 更新密码
    const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS)
    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now', 'localtime') WHERE id = ?")
      .run(newHash, userId)

    res.json({ success: true, message: '密码修改成功' })
  } catch (error) {
    console.error('修改密码失败:', error)
    res.status(500).json({ success: false, message: '修改密码失败' })
  }
})

// 刷新 Token
router.post('/refresh', authenticateToken, (req, res) => {
  try {
    const userId = (req as any).userId
    const username = (req as any).username
    const authType = (req as any).authType
    const role = (req as any).role

    // 生成新的 Token
    const token = jwt.sign(
      { userId: Number(userId), username, authType, role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    res.json({ success: true, data: { token } })
  } catch (error) {
    console.error('刷新 Token 失败:', error)
    res.status(500).json({ success: false, message: '刷新 Token 失败' })
  }
})

// 登出
router.post('/logout', authenticateToken, (req, res) => {
  res.json({ success: true, message: '登出成功' })
})

// JWT 认证中间件
export function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1] // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ success: false, message: '未提供认证令牌' })
  }

  jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
    if (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: '登录已过期，请重新登录' })
      }
      return res.status(403).json({ success: false, message: '无效的认证令牌' })
    }

    req.userId = decoded.userId
    req.username = decoded.username
    req.authType = decoded.authType
    req.role = decoded.role
    next()
  })
}

// 管理员权限中间件
export function requireAdmin(req: any, res: any, next: any) {
  if (req.role === 'admin') {
    next()
  } else {
    res.status(403).json({ success: false, message: '需要管理员权限' })
  }
}

export default router

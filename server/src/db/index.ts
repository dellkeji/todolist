import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const DB_DIR = path.join(process.cwd(), 'data')
const DB_PATH = path.join(DB_DIR, 'todolist.db')

// 确保数据目录存在
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true })
}

const db = new Database(DB_PATH)

// 启用 WAL 模式提升性能
db.pragma('journal_mode = WAL')

// 表结构迁移：检查并添加新列
function migrateSchema() {
  try {
    // 检查 users 表是否有 role 列
    const userColumns = db.prepare(`PRAGMA table_info(users)`).all() as any[]
    const hasRole = userColumns.some(col => col.name === 'role')
    const hasStatus = userColumns.some(col => col.name === 'status')

    if (!hasRole) {
      console.log('🔄 添加 users.role 列...')
      db.exec(`ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user'`)
    }

    if (!hasStatus) {
      console.log('🔄 添加 users.status 列...')
      db.exec(`ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active'`)
    }

    // 检查 system_config 表是否存在
    const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='system_config'`).all()
    if (tables.length === 0) {
      console.log('🔄 创建 system_config 表...')
      db.exec(`
        CREATE TABLE system_config (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          key TEXT UNIQUE NOT NULL,
          value TEXT,
          description TEXT,
          updated_at TEXT DEFAULT (datetime('now', 'localtime'))
        )
      `)

      // 初始化默认系统配置
      db.exec(`
        INSERT OR IGNORE INTO system_config (key, value, description) VALUES
          ('ldap_enabled', 'false', '是否启用LDAP登录'),
          ('ldap_server_url', '', 'LDAP服务器地址'),
          ('ldap_bind_dn', '', 'LDAP绑定DN'),
          ('ldap_bind_password', '', 'LDAP绑定密码'),
          ('ldap_user_base_dn', '', 'LDAP用户搜索基础DN'),
          ('ldap_user_filter', '(uid={{username}})', 'LDAP用户过滤条件'),
          ('ldap_username_attribute', 'uid', 'LDAP用户名属性'),
          ('ldap_display_name_attribute', 'cn', 'LDAP显示名属性'),
          ('ldap_email_attribute', 'mail', 'LDAP邮箱属性'),
          ('wecom_enabled', 'false', '是否启用企业微信登录'),
          ('wecom_corpid', '', '企业微信CorpID'),
          ('wecom_agentid', '', '企业微信AgentID'),
          ('wecom_secret', '', '企业微信Secret'),
          ('wecom_redirect_uri', '', '企业微信登录回调地址'),
          ('sso_enabled', 'false', '是否启用SSO登录'),
          ('sso_login_url', '', 'SSO登录地址'),
          ('sso_callback_url', '', 'SSO回调地址'),
          ('allow_register', 'true', '是否允许新用户注册'),
          ('default_auth_type', 'local', '默认登录方式')
      `)
    }

    console.log('✅ 数据库结构迁移完成')
  } catch (err) {
    console.error('数据库迁移失败:', err)
  }
}

migrateSchema()

// 初始化表结构（IF NOT EXISTS 不会覆盖已有表）
db.exec(`
  -- 用户表
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    email TEXT,
    display_name TEXT,
    avatar TEXT,
    role TEXT DEFAULT 'user', -- admin, user
    auth_type TEXT DEFAULT 'local', -- local, ldap, wecom, sso
    auth_provider_id TEXT, -- 第三方登录的ID
    status TEXT DEFAULT 'active', -- active, disabled
    last_login_at TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  -- 任务表（关联用户）
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT DEFAULT '',
    date TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 用户配置表（每个用户独立配置）
  CREATE TABLE IF NOT EXISTS user_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    webhook_url TEXT DEFAULT '',
    morning_reminder TEXT DEFAULT '09:30',
    evening_reminder TEXT DEFAULT '19:00',
    enable_desktop_notify INTEGER DEFAULT 1,
    enable_wecom_notify INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 自定义定时提醒表（关联用户）
  CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    message TEXT DEFAULT '',
    time TEXT NOT NULL,
    days TEXT DEFAULT '1,2,3,4,5,6,0',
    enabled INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 旧表兼容：迁移现有数据到默认用户（如果存在旧表）
  -- 注意：首次部署时旧表不存在，会静默失败

  -- 创建默认管理员用户（如果不存在）
  INSERT OR IGNORE INTO users (id, username, password_hash, display_name, role, auth_type) 
  VALUES (1, 'admin', '$2b$10$YourHashedPasswordHere', '管理员', 'admin', 'local');

  -- 为默认用户创建配置
  INSERT OR IGNORE INTO user_config (user_id, webhook_url, morning_reminder, evening_reminder, enable_desktop_notify, enable_wecom_notify)
  VALUES (1, '', '09:30', '19:00', 1, 0);

  -- 系统配置表（管理员配置LDAP/企微/SSO等）
  CREATE TABLE IF NOT EXISTS system_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    value TEXT,
    description TEXT,
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  -- 初始化默认系统配置
  INSERT OR IGNORE INTO system_config (key, value, description) VALUES
    ('ldap_enabled', 'false', '是否启用LDAP登录'),
    ('ldap_server_url', '', 'LDAP服务器地址'),
    ('ldap_bind_dn', '', 'LDAP绑定DN'),
    ('ldap_bind_password', '', 'LDAP绑定密码'),
    ('ldap_user_base_dn', '', 'LDAP用户搜索基础DN'),
    ('ldap_user_filter', '(uid={{username}})', 'LDAP用户过滤条件'),
    ('ldap_username_attribute', 'uid', 'LDAP用户名属性'),
    ('ldap_display_name_attribute', 'cn', 'LDAP显示名属性'),
    ('ldap_email_attribute', 'mail', 'LDAP邮箱属性'),
    ('wecom_enabled', 'false', '是否启用企业微信登录'),
    ('wecom_corpid', '', '企业微信CorpID'),
    ('wecom_agentid', '', '企业微信AgentID'),
    ('wecom_secret', '', '企业微信Secret'),
    ('wecom_redirect_uri', '', '企业微信登录回调地址'),
    ('sso_enabled', 'false', '是否启用SSO登录'),
    ('sso_login_url', '', 'SSO登录地址'),
    ('sso_callback_url', '', 'SSO回调地址'),
    ('allow_register', 'true', '是否允许新用户注册'),
    ('default_auth_type', 'local', '默认登录方式');
`)

// 检查是否需要迁移旧数据
const migrateOldData = () => {
  try {
    // 检查是否存在旧表结构（没有 user_id 的 tasks 表）
    const oldTasksExists = db.prepare(`
      SELECT COUNT(*) as count FROM pragma_table_info('tasks') WHERE name = 'user_id'
    `).get() as { count: number }

    if (oldTasksExists.count === 0) {
      console.log('🔄 检测到旧数据结构，开始迁移...')
      
      // 备份旧表
      db.exec(`
        ALTER TABLE tasks RENAME TO tasks_old;
        ALTER TABLE reminders RENAME TO reminders_old;
        ALTER TABLE config RENAME TO config_old;
      `)

      // 重新创建新表（上面已创建）
      // 迁移任务数据到默认用户
      db.exec(`
        INSERT INTO tasks (id, user_id, title, content, date, completed, created_at, updated_at)
        SELECT id, 1, title, content, date, completed, created_at, updated_at FROM tasks_old;
      `)

      // 迁移提醒数据到默认用户
      db.exec(`
        INSERT INTO reminders (id, user_id, title, message, time, days, enabled, created_at)
        SELECT id, 1, title, message, time, days, enabled, created_at FROM reminders_old;
      `)

      // 迁移配置数据到默认用户
      db.exec(`
        INSERT OR REPLACE INTO user_config (user_id, webhook_url, morning_reminder, evening_reminder, enable_desktop_notify, enable_wecom_notify)
        SELECT 1, 
          COALESCE((SELECT value FROM config_old WHERE key = 'webhook_url'), ''),
          COALESCE((SELECT value FROM config_old WHERE key = 'morning_reminder'), '09:30'),
          COALESCE((SELECT value FROM config_old WHERE key = 'evening_reminder'), '19:00'),
          COALESCE((SELECT value FROM config_old WHERE key = 'enable_desktop_notify'), '1'),
          COALESCE((SELECT value FROM config_old WHERE key = 'enable_wecom_notify'), '0');
      `)

      // 删除旧表
      db.exec(`
        DROP TABLE tasks_old;
        DROP TABLE reminders_old;
        DROP TABLE config_old;
      `)

      console.log('✅ 数据迁移完成')
    }
  } catch (err) {
    // 首次运行或没有旧数据，忽略错误
    console.log('ℹ️ 无需迁移或首次运行')
  }
}

migrateOldData()

console.log('✅ SQLite 数据库初始化完成:', DB_PATH)

export default db

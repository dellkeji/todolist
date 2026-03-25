import { Client } from 'ldapts'
import db from '../db'

// 获取系统配置
function getSystemConfig(key: string): string {
  const row: any = db.prepare('SELECT value FROM system_config WHERE key = ?').get(key)
  return row ? row.value : ''
}

// LDAP认证
export async function authenticateWithLDAP(username: string, password: string): Promise<{
  success: boolean
  user?: {
    username: string
    displayName: string
    email: string
  }
  message?: string
}> {
  const enabled = getSystemConfig('ldap_enabled') === 'true'
  if (!enabled) {
    return { success: false, message: 'LDAP登录未启用' }
  }

  const serverUrl = getSystemConfig('ldap_server_url')
  const bindDN = getSystemConfig('ldap_bind_dn')
  const bindPassword = getSystemConfig('ldap_bind_password')
  const userBaseDN = getSystemConfig('ldap_user_base_dn')
  const userFilter = getSystemConfig('ldap_user_filter')
  const usernameAttr = getSystemConfig('ldap_username_attribute') || 'uid'
  const displayNameAttr = getSystemConfig('ldap_display_name_attribute') || 'cn'
  const emailAttr = getSystemConfig('ldap_email_attribute') || 'mail'

  if (!serverUrl || !userBaseDN) {
    return { success: false, message: 'LDAP配置不完整' }
  }

  const client = new Client({
    url: serverUrl,
    timeout: 10000,
    connectTimeout: 5000
  })

  try {
    // 如果配置了bindDN，先用管理员账号绑定
    if (bindDN && bindPassword) {
      await client.bind(bindDN, bindPassword)
    }

    // 搜索用户
    const filter = userFilter.replace('{{username}}', username)
    const { searchEntries } = await client.search(userBaseDN, {
      scope: 'sub',
      filter,
      attributes: [usernameAttr, displayNameAttr, emailAttr, 'dn']
    })

    if (searchEntries.length === 0) {
      return { success: false, message: '用户不存在' }
    }

    const userEntry = searchEntries[0]
    const userDN = userEntry.dn as string

    // 尝试用用户提供的密码绑定验证
    try {
      const userClient = new Client({ url: serverUrl })
      await userClient.bind(userDN, password)
      await userClient.unbind()
    } catch (err) {
      return { success: false, message: '密码错误' }
    }

    // 提取用户信息
    const displayName = (userEntry[displayNameAttr] as string) || username
    const email = (userEntry[emailAttr] as string) || ''

    return {
      success: true,
      user: {
        username,
        displayName,
        email
      }
    }
  } catch (err: any) {
    console.error('LDAP认证错误:', err)
    return { success: false, message: 'LDAP服务器连接失败' }
  } finally {
    try {
      await client.unbind()
    } catch {}
  }
}

// 获取LDAP配置
export function getLDAPConfig() {
  return {
    enabled: getSystemConfig('ldap_enabled') === 'true',
    serverUrl: getSystemConfig('ldap_server_url'),
    bindDN: getSystemConfig('ldap_bind_dn'),
    userBaseDN: getSystemConfig('ldap_user_base_dn'),
    userFilter: getSystemConfig('ldap_user_filter'),
    usernameAttribute: getSystemConfig('ldap_username_attribute'),
    displayNameAttribute: getSystemConfig('ldap_display_name_attribute'),
    emailAttribute: getSystemConfig('ldap_email_attribute')
  }
}

// 更新LDAP配置（管理员）
export function updateLDAPConfig(config: {
  enabled?: boolean
  serverUrl?: string
  bindDN?: string
  bindPassword?: string
  userBaseDN?: string
  userFilter?: string
  usernameAttribute?: string
  displayNameAttribute?: string
  emailAttribute?: string
}) {
  const updates: Array<{ key: string; value: string }> = []

  if (config.enabled !== undefined) updates.push({ key: 'ldap_enabled', value: config.enabled.toString() })
  if (config.serverUrl !== undefined) updates.push({ key: 'ldap_server_url', value: config.serverUrl })
  if (config.bindDN !== undefined) updates.push({ key: 'ldap_bind_dn', value: config.bindDN })
  if (config.bindPassword !== undefined) updates.push({ key: 'ldap_bind_password', value: config.bindPassword })
  if (config.userBaseDN !== undefined) updates.push({ key: 'ldap_user_base_dn', value: config.userBaseDN })
  if (config.userFilter !== undefined) updates.push({ key: 'ldap_user_filter', value: config.userFilter })
  if (config.usernameAttribute !== undefined) updates.push({ key: 'ldap_username_attribute', value: config.usernameAttribute })
  if (config.displayNameAttribute !== undefined) updates.push({ key: 'ldap_display_name_attribute', value: config.displayNameAttribute })
  if (config.emailAttribute !== undefined) updates.push({ key: 'ldap_email_attribute', value: config.emailAttribute })

  const stmt = db.prepare("UPDATE system_config SET value = ?, updated_at = datetime('now', 'localtime') WHERE key = ?")
  for (const { key, value } of updates) {
    stmt.run(value, key)
  }

  return { success: true }
}

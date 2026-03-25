import axios from 'axios'
import db from '../db'

// 获取系统配置
function getSystemConfig(key: string): string {
  const row: any = db.prepare('SELECT value FROM system_config WHERE key = ?').get(key)
  return row ? row.value : ''
}

// 企业微信配置
export function getWeComConfig() {
  return {
    enabled: getSystemConfig('wecom_enabled') === 'true',
    corpId: getSystemConfig('wecom_corpid'),
    agentId: getSystemConfig('wecom_agentid'),
    secret: getSystemConfig('wecom_secret'),
    redirectUri: getSystemConfig('wecom_redirect_uri')
  }
}

// 更新企业微信配置（管理员）
export function updateWeComConfig(config: {
  enabled?: boolean
  corpId?: string
  agentId?: string
  secret?: string
  redirectUri?: string
}) {
  const updates: Array<{ key: string; value: string }> = []

  if (config.enabled !== undefined) updates.push({ key: 'wecom_enabled', value: config.enabled.toString() })
  if (config.corpId !== undefined) updates.push({ key: 'wecom_corpid', value: config.corpId })
  if (config.agentId !== undefined) updates.push({ key: 'wecom_agentid', value: config.agentId })
  if (config.secret !== undefined) updates.push({ key: 'wecom_secret', value: config.secret })
  if (config.redirectUri !== undefined) updates.push({ key: 'wecom_redirect_uri', value: config.redirectUri })

  const stmt = db.prepare("UPDATE system_config SET value = ?, updated_at = datetime('now', 'localtime') WHERE key = ?")
  for (const { key, value } of updates) {
    stmt.run(value, key)
  }

  return { success: true }
}

// 获取企业微信扫码登录URL
export function getWeComLoginUrl(state: string = ''): string {
  const config = getWeComConfig()
  if (!config.enabled || !config.corpId || !config.agentId) {
    return ''
  }

  // 企业微信扫码登录URL
  const redirectUri = encodeURIComponent(config.redirectUri || '')
  return `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${config.corpId}&redirect_uri=${redirectUri}&response_type=code&scope=snsapi_base&state=${state}#wechat_redirect`
}

// 获取访问令牌
async function getAccessToken(): Promise<string | null> {
  const config = getWeComConfig()
  if (!config.corpId || !config.secret) return null

  try {
    const response = await axios.get('https://qyapi.weixin.qq.com/cgi-bin/gettoken', {
      params: {
        corpid: config.corpId,
        corpsecret: config.secret
      }
    })

    if (response.data.access_token) {
      return response.data.access_token
    }
    return null
  } catch (err) {
    console.error('获取企业微信access_token失败:', err)
    return null
  }
}

// 通过code获取用户信息
export async function getUserInfoByCode(code: string): Promise<{
  success: boolean
  user?: {
    userId: string
    username: string
    displayName: string
    email?: string
    avatar?: string
  }
  message?: string
}> {
  const config = getWeComConfig()
  if (!config.enabled) {
    return { success: false, message: '企业微信登录未启用' }
  }

  const accessToken = await getAccessToken()
  if (!accessToken) {
    return { success: false, message: '无法获取访问令牌' }
  }

  try {
    // 获取用户ID
    const userIdResponse = await axios.get('https://qyapi.weixin.qq.com/cgi-bin/user/getuserinfo', {
      params: {
        access_token: accessToken,
        code: code
      }
    })

    if (userIdResponse.data.errcode !== 0) {
      return { success: false, message: userIdResponse.data.errmsg || '获取用户信息失败' }
    }

    const userId = userIdResponse.data.UserId || userIdResponse.data.OpenId
    if (!userId) {
      return { success: false, message: '无法获取用户ID' }
    }

    // 获取用户详细信息
    const userInfoResponse = await axios.get('https://qyapi.weixin.qq.com/cgi-bin/user/get', {
      params: {
        access_token: accessToken,
        userid: userId
      }
    })

    if (userInfoResponse.data.errcode !== 0) {
      return { success: false, message: userInfoResponse.data.errmsg || '获取用户详情失败' }
    }

    const userData = userInfoResponse.data

    return {
      success: true,
      user: {
        userId: userId,
        username: userData.alias || userData.userid,
        displayName: userData.name,
        email: userData.email,
        avatar: userData.avatar
      }
    }
  } catch (err: any) {
    console.error('企业微信获取用户信息失败:', err)
    return { success: false, message: '企业微信接口调用失败' }
  }
}

import axios from 'axios'
import type { Task, Config, TaskStats, ApiResponse, User } from '../types'

const http = axios.create({
  baseURL: '/api',
  timeout: 10000
})

// 请求拦截器：自动添加 Token
http.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器：处理 401 未授权
http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // 排除登录/注册接口
      const isAuthEndpoint = error.config?.url?.includes('/auth/')
      if (!isAuthEndpoint) {
        // Token 过期或无效，清除登录状态
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// 认证相关 API
export const authApi = {
  // 注册
  register: (data: { username: string; password: string; email?: string; displayName?: string }) =>
    http.post<ApiResponse<{ token: string; user: User }>>('/auth/register', data).then(r => r.data),

  // 本地登录
  login: (data: { username: string; password: string }) =>
    http.post<ApiResponse<{ token: string; user: User }>>('/auth/login', data).then(r => r.data),

  // LDAP登录
  loginLDAP: (data: { username: string; password: string }) =>
    http.post<ApiResponse<{ token: string; user: User }>>('/auth/login/ldap', data).then(r => r.data),

  // 获取企业微信登录URL
  getWeComLoginUrl: (state?: string) =>
    http.get<ApiResponse<{ url: string }>>('/auth/login/wecom/url', { params: { state } }).then(r => r.data),

  // 企业微信登录回调
  weComCallback: (code: string) =>
    http.post<ApiResponse<{ token: string; user: User }>>('/auth/login/wecom/callback', { code }).then(r => r.data),

  // 获取登录方式配置
  getLoginMethods: () =>
    http.get<ApiResponse<{
      local: { enabled: boolean }
      ldap: { enabled: boolean }
      wecom: { enabled: boolean }
      sso: { enabled: boolean }
      allowRegister: boolean
      defaultAuthType: string
    }>>('/auth/login-methods').then(r => r.data),

  // 获取当前用户信息
  getMe: () =>
    http.get<ApiResponse<User>>('/auth/me').then(r => r.data),

  // 修改密码
  changePassword: (data: { oldPassword: string; newPassword: string }) =>
    http.post<ApiResponse<null>>('/auth/change-password', data).then(r => r.data),

  // 刷新 Token
  refreshToken: () =>
    http.post<ApiResponse<{ token: string }>>('/auth/refresh').then(r => r.data),

  // 登出
  logout: () =>
    http.post<ApiResponse<null>>('/auth/logout').then(r => r.data)
}

// 管理员 API
export const adminApi = {
  // 获取用户列表
  getUsers: () =>
    http.get<ApiResponse<User[]>>('/admin/users').then(r => r.data),

  // 获取用户详情
  getUser: (id: number) =>
    http.get<ApiResponse<User & { stats?: any }>>(`/admin/users/${id}`).then(r => r.data),

  // 更新用户角色
  updateUserRole: (id: number, role: 'admin' | 'user') =>
    http.patch<ApiResponse<null>>(`/admin/users/${id}/role`, { role }).then(r => r.data),

  // 更新用户状态
  updateUserStatus: (id: number, status: 'active' | 'disabled') =>
    http.patch<ApiResponse<null>>(`/admin/users/${id}/status`, { status }).then(r => r.data),

  // 删除用户
  deleteUser: (id: number) =>
    http.delete<ApiResponse<null>>(`/admin/users/${id}`).then(r => r.data),

  // 获取系统配置
  getSystemConfig: () =>
    http.get<ApiResponse<Record<string, string>>>('/admin/config').then(r => r.data),

  // 更新系统配置
  updateSystemConfig: (configs: Record<string, string>) =>
    http.put<ApiResponse<null>>('/admin/config', configs).then(r => r.data),

  // 获取LDAP配置
  getLDAPConfig: () =>
    http.get<ApiResponse<any>>('/admin/config/ldap').then(r => r.data),

  // 更新LDAP配置
  updateLDAPConfig: (config: any) =>
    http.put<ApiResponse<null>>('/admin/config/ldap', config).then(r => r.data),

  // 测试LDAP连接
  testLDAPConnection: (config: { serverUrl: string; bindDN?: string; bindPassword?: string }) =>
    http.post<ApiResponse<null>>('/admin/config/ldap/test', config).then(r => r.data),

  // 获取企业微信配置
  getWeComConfig: () =>
    http.get<ApiResponse<any>>('/admin/config/wecom').then(r => r.data),

  // 更新企业微信配置
  updateWeComConfig: (config: any) =>
    http.put<ApiResponse<null>>('/admin/config/wecom', config).then(r => r.data),

  // 获取系统统计
  getStats: () =>
    http.get<ApiResponse<any>>('/admin/stats').then(r => r.data)
}

// 任务相关 API
export const taskApi = {
  // 获取任务列表
  getByDate: (date: string) =>
    http.get<ApiResponse<Task[]>>('/tasks', { params: { date } }).then(r => r.data),

  // 获取单个任务
  getById: (id: number) =>
    http.get<ApiResponse<Task>>(`/tasks/${id}`).then(r => r.data),

  // 创建任务
  create: (data: { title: string; content: string; date: string }) =>
    http.post<ApiResponse<Task>>('/tasks', data).then(r => r.data),

  // 更新任务
  update: (id: number, data: Partial<Task>) =>
    http.put<ApiResponse<Task>>(`/tasks/${id}`, data).then(r => r.data),

  // 切换完成状态
  toggle: (id: number) =>
    http.patch<ApiResponse<Task>>(`/tasks/${id}/toggle`).then(r => r.data),

  // 删除任务
  delete: (id: number) =>
    http.delete<ApiResponse<null>>(`/tasks/${id}`).then(r => r.data),

  // 获取统计
  getStats: (date: string) =>
    http.get<ApiResponse<TaskStats>>(`/tasks/stats/${date}`).then(r => r.data)
}

// 配置相关 API
export const configApi = {
  // 获取所有配置
  getAll: () =>
    http.get<ApiResponse<Config>>('/config').then(r => r.data),

  // 更新单个配置
  update: (key: string, value: string) =>
    http.put<ApiResponse<null>>(`/config/${key}`, { value }).then(r => r.data),

  // 批量更新配置
  batchUpdate: (configs: Record<string, string>) =>
    http.post<ApiResponse<null>>('/config/batch', configs).then(r => r.data),

  // 测试提醒
  testReminder: (type: 'morning' | 'evening') =>
    http.post<ApiResponse<null>>('/config/test-reminder', { type }).then(r => r.data)
}

// 自定义提醒 API
export const remindersApi = {
  getAll: () =>
    http.get<ApiResponse<any[]>>('/reminders').then(r => r.data),

  create: (data: { title: string; message: string; time: string; days: string }) =>
    http.post<ApiResponse<any>>('/reminders', data).then(r => r.data),

  update: (id: number, data: { title: string; message: string; time: string; days: string; enabled: boolean }) =>
    http.put<ApiResponse<null>>(`/reminders/${id}`, data).then(r => r.data),

  toggle: (id: number) =>
    http.patch<ApiResponse<any>>(`/reminders/${id}/toggle`).then(r => r.data),

  delete: (id: number) =>
    http.delete<ApiResponse<null>>(`/reminders/${id}`).then(r => r.data)
}

// 备份相关 API
export const backupApi = {
  exportData: () =>
    http.get('/backup/export', { responseType: 'blob' }),

  importData: (data: any) =>
    http.post<ApiResponse<any>>('/backup/import', data).then(r => r.data)
}

export default http

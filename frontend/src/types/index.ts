export interface Task {
  id: number
  title: string
  content: string
  date: string
  completed: number
  created_at: string
  updated_at: string
}

export interface Config {
  webhook_url: string
  morning_reminder: string
  evening_reminder: string
  [key: string]: string
}

export interface TaskStats {
  total: number
  completed: number
  uncompleted: number
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
}

export interface User {
  id: number
  username: string
  email?: string
  displayName?: string
  avatar?: string
  authType: 'local' | 'ldap' | 'wecom' | 'sso'
  lastLoginAt?: string
  createdAt?: string
}

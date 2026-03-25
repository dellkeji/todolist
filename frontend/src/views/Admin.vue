<template>
  <div class="max-w-6xl mx-auto px-4 py-6">
    <!-- 页面标题 -->
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h1 class="text-lg font-semibold text-text-primary">管理员后台</h1>
        <p class="text-sm text-text-secondary mt-1">用户管理、系统配置和统计信息</p>
      </div>
      <div class="flex items-center gap-2">
        <span class="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">管理员</span>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="grid grid-cols-4 gap-4 mb-6">
      <div class="card p-4">
        <div class="text-2xl font-bold text-text-primary">{{ stats.users?.total || 0 }}</div>
        <div class="text-xs text-text-secondary">总用户数</div>
      </div>
      <div class="card p-4">
        <div class="text-2xl font-bold text-success">{{ stats.users?.active || 0 }}</div>
        <div class="text-xs text-text-secondary">活跃用户</div>
      </div>
      <div class="card p-4">
        <div class="text-2xl font-bold text-primary">{{ stats.tasks?.total || 0 }}</div>
        <div class="text-xs text-text-secondary">总任务数</div>
      </div>
      <div class="card p-4">
        <div class="text-2xl font-bold text-orange-500">{{ stats.todayActive || 0 }}</div>
        <div class="text-xs text-text-secondary">今日活跃</div>
      </div>
    </div>

    <!-- 标签切换 -->
    <div class="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg mb-6 w-fit">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        @click="activeTab = tab.key"
        class="px-4 py-2 text-sm font-medium rounded-md transition-all"
        :class="activeTab === tab.key ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- 用户管理 -->
    <div v-if="activeTab === 'users'" class="card overflow-hidden">
      <div class="p-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-text-primary">用户列表</h2>
        <button @click="loadUsers" class="text-xs text-primary hover:underline">刷新</button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-text-secondary">用户</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-text-secondary">登录方式</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-text-secondary">角色</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-text-secondary">状态</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-text-secondary">最后登录</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-text-secondary">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
            <tr v-for="user in users" :key="user.id" class="hover:bg-gray-50 dark:hover:bg-gray-800/50">
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span class="text-xs font-medium text-primary">{{ user.displayName?.[0] || user.username[0] }}</span>
                  </div>
                  <div>
                    <div class="font-medium text-text-primary">{{ user.displayName || user.username }}</div>
                    <div class="text-xs text-text-secondary">{{ user.email || user.username }}</div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 text-xs rounded-full" :class="authTypeClass(user.authType)">
                  {{ authTypeLabel(user.authType) }}
                </span>
              </td>
              <td class="px-4 py-3">
                <select
                  v-model="user.role"
                  @change="updateUserRole(user.id, user.role)"
                  :disabled="user.id === currentUserId"
                  class="text-xs border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                >
                  <option value="admin">管理员</option>
                  <option value="user">普通用户</option>
                </select>
              </td>
              <td class="px-4 py-3">
                <button
                  @click="toggleUserStatus(user)"
                  :disabled="user.id === currentUserId"
                  class="px-2 py-0.5 text-xs rounded-full transition-colors"
                  :class="user.status === 'active' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'"
                >
                  {{ user.status === 'active' ? '正常' : '已禁用' }}
                </button>
              </td>
              <td class="px-4 py-3 text-text-secondary">
                {{ user.lastLoginAt ? formatDate(user.lastLoginAt) : '从未登录' }}
              </td>
              <td class="px-4 py-3">
                <button
                  v-if="user.id !== currentUserId"
                  @click="deleteUser(user.id)"
                  class="text-xs text-danger hover:underline"
                >
                  删除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 登录方式配置 -->
    <div v-if="activeTab === 'auth'" class="space-y-4">
      <!-- 基本配置 -->
      <div class="card p-5">
        <h2 class="text-sm font-semibold text-text-primary mb-4">基本配置</h2>
        <div class="space-y-4">
          <label class="flex items-center gap-3">
            <input v-model="systemConfig.allow_register" type="checkbox" class="rounded border-gray-300 text-primary" />
            <span class="text-sm text-text-regular">允许新用户注册</span>
          </label>
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1">默认登录方式</label>
            <select v-model="systemConfig.default_auth_type" class="input-base text-sm">
              <option value="local">账号密码</option>
              <option value="ldap">LDAP</option>
            </select>
          </div>
        </div>
      </div>

      <!-- LDAP配置 -->
      <div class="card p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-sm font-semibold text-text-primary">LDAP 配置</h2>
          <label class="flex items-center gap-2">
            <input v-model="systemConfig.ldap_enabled" type="checkbox" class="rounded border-gray-300 text-primary" />
            <span class="text-xs text-text-secondary">启用</span>
          </label>
        </div>
        <div v-if="systemConfig.ldap_enabled" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-text-secondary mb-1">服务器地址</label>
              <input v-model="systemConfig.ldap_server_url" type="text" class="input-base text-sm" placeholder="ldap://localhost:389" />
            </div>
            <div>
              <label class="block text-xs font-medium text-text-secondary mb-1">用户基础 DN</label>
              <input v-model="systemConfig.ldap_user_base_dn" type="text" class="input-base text-sm" placeholder="ou=users,dc=example,dc=com" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-text-secondary mb-1">绑定 DN</label>
              <input v-model="systemConfig.ldap_bind_dn" type="text" class="input-base text-sm" placeholder="cn=admin,dc=example,dc=com" />
            </div>
            <div>
              <label class="block text-xs font-medium text-text-secondary mb-1">绑定密码</label>
              <input v-model="systemConfig.ldap_bind_password" type="password" class="input-base text-sm" placeholder="留空使用匿名绑定" />
            </div>
          </div>
          <div class="flex gap-2">
            <button @click="testLDAP" :disabled="testingLDAP" class="btn-secondary text-sm">
              {{ testingLDAP ? '测试中...' : '测试连接' }}
            </button>
          </div>
        </div>
      </div>

      <!-- 企业微信配置 -->
      <div class="card p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-sm font-semibold text-text-primary">企业微信配置</h2>
          <label class="flex items-center gap-2">
            <input v-model="systemConfig.wecom_enabled" type="checkbox" class="rounded border-gray-300 text-primary" />
            <span class="text-xs text-text-secondary">启用</span>
          </label>
        </div>
        <div v-if="systemConfig.wecom_enabled" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-text-secondary mb-1">CorpID</label>
              <input v-model="systemConfig.wecom_corpid" type="text" class="input-base text-sm" />
            </div>
            <div>
              <label class="block text-xs font-medium text-text-secondary mb-1">AgentID</label>
              <input v-model="systemConfig.wecom_agentid" type="text" class="input-base text-sm" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1">Secret</label>
            <input v-model="systemConfig.wecom_secret" type="password" class="input-base text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1">回调地址</label>
            <input v-model="systemConfig.wecom_redirect_uri" type="text" class="input-base text-sm" placeholder="http://localhost:5173/login" />
          </div>
        </div>
      </div>

      <!-- 保存按钮 -->
      <div class="flex justify-end">
        <button @click="saveSystemConfig" :disabled="saving" class="btn-primary">
          {{ saving ? '保存中...' : '保存配置' }}
        </button>
      </div>
    </div>

    <!-- Toast -->
    <Transition name="toast">
      <div
        v-if="toast.show"
        class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium text-white flex items-center gap-2"
        :class="toast.type === 'success' ? 'bg-success' : 'bg-danger'"
      >
        <CheckCircle2 v-if="toast.type === 'success'" :size="15" />
        <AlertCircle v-else :size="15" />
        {{ toast.message }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { CheckCircle2, AlertCircle } from 'lucide-vue-next'
import { adminApi } from '../api'
import type { User } from '../types'

const tabs = [
  { key: 'users', label: '用户管理' },
  { key: 'auth', label: '登录配置' }
]

const activeTab = ref('users')
const users = ref<User[]>([])
const stats = ref<any>({})
const systemConfig = ref<Record<string, any>>({})
const loading = ref(false)
const saving = ref(false)
const testingLDAP = ref(false)

const toast = ref({ show: false, message: '', type: 'success' as 'success' | 'error' })

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = { show: true, message, type }
  setTimeout(() => { toast.value.show = false }, 3000)
}

const currentUserId = computed(() => {
  const user = localStorage.getItem('user')
  if (user) {
    try {
      return JSON.parse(user).id
    } catch {}
  }
  return 0
})

function authTypeLabel(type: string) {
  const map: Record<string, string> = {
    local: '本地',
    ldap: 'LDAP',
    wecom: '企微',
    sso: 'SSO'
  }
  return map[type] || type
}

function authTypeClass(type: string) {
  const map: Record<string, string> = {
    local: 'bg-gray-100 text-gray-600',
    ldap: 'bg-blue-100 text-blue-600',
    wecom: 'bg-green-100 text-green-600',
    sso: 'bg-purple-100 text-purple-600'
  }
  return map[type] || 'bg-gray-100 text-gray-600'
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

async function loadUsers() {
  loading.value = true
  try {
    const res = await adminApi.getUsers()
    if (res.success) {
      users.value = res.data || []
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || '加载用户失败', 'error')
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  try {
    const res = await adminApi.getStats()
    if (res.success) {
      stats.value = res.data || {}
    }
  } catch (err) {
    console.error('加载统计失败:', err)
  }
}

async function loadSystemConfig() {
  try {
    const res = await adminApi.getSystemConfig()
    if (res.success) {
      systemConfig.value = res.data || {}
    }
  } catch (err) {
    console.error('加载系统配置失败:', err)
  }
}

async function updateUserRole(userId: number, role: string) {
  try {
    const res = await adminApi.updateUserRole(userId, role as 'admin' | 'user')
    if (res.success) {
      showToast('角色更新成功')
    } else {
      showToast(res.message || '更新失败', 'error')
      loadUsers() // 刷新列表恢复原始值
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || '更新失败', 'error')
    loadUsers() // 刷新列表恢复原始值
  }
}

async function toggleUserStatus(user: User) {
  const newStatus = user.status === 'active' ? 'disabled' : 'active'
  try {
    const res = await adminApi.updateUserStatus(user.id, newStatus)
    if (res.success) {
      user.status = newStatus
      showToast(newStatus === 'active' ? '用户已启用' : '用户已禁用')
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || '操作失败', 'error')
  }
}

async function deleteUser(userId: number) {
  if (!confirm('确定要删除该用户吗？此操作不可恢复！')) return
  try {
    const res = await adminApi.deleteUser(userId)
    if (res.success) {
      showToast('用户已删除')
      loadUsers()
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || '删除失败', 'error')
  }
}

async function testLDAP() {
  testingLDAP.value = true
  try {
    const res = await adminApi.testLDAPConnection({
      serverUrl: systemConfig.value.ldap_server_url,
      bindDN: systemConfig.value.ldap_bind_dn,
      bindPassword: systemConfig.value.ldap_bind_password
    })
    if (res.success) {
      showToast('LDAP连接成功')
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || '连接失败', 'error')
  } finally {
    testingLDAP.value = false
  }
}

async function saveSystemConfig() {
  saving.value = true
  try {
    const res = await adminApi.updateSystemConfig({
      allow_register: systemConfig.value.allow_register?.toString() || 'true',
      default_auth_type: systemConfig.value.default_auth_type || 'local',
      ldap_enabled: systemConfig.value.ldap_enabled?.toString() || 'false',
      ldap_server_url: systemConfig.value.ldap_server_url || '',
      ldap_bind_dn: systemConfig.value.ldap_bind_dn || '',
      ldap_bind_password: systemConfig.value.ldap_bind_password || '',
      ldap_user_base_dn: systemConfig.value.ldap_user_base_dn || '',
      wecom_enabled: systemConfig.value.wecom_enabled?.toString() || 'false',
      wecom_corpid: systemConfig.value.wecom_corpid || '',
      wecom_agentid: systemConfig.value.wecom_agentid || '',
      wecom_secret: systemConfig.value.wecom_secret || '',
      wecom_redirect_uri: systemConfig.value.wecom_redirect_uri || ''
    })
    if (res.success) {
      showToast('配置已保存')
      loadSystemConfig()
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || '保存失败', 'error')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadUsers()
  loadStats()
  loadSystemConfig()
})
</script>

<style scoped>
.toast-enter-active, .toast-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}
.toast-enter-from, .toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(12px);
}
</style>

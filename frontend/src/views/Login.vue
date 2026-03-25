<template>
  <div class="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-primary/5 via-bg to-primary/10">
    <div class="w-full max-w-md">
      <!-- Logo -->
      <div class="text-center mb-8">
        <div class="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/30">
          <CheckSquare class="w-8 h-8 text-white" />
        </div>
        <h1 class="text-2xl font-bold text-text-primary">TodoList</h1>
        <p class="text-sm text-text-secondary mt-1">高效管理你的每一天</p>
      </div>

      <!-- 登录/注册卡片 -->
      <div class="card p-8">
        <!-- 标签切换 -->
        <div class="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg mb-6">
          <button
            @click="mode = 'login'"
            class="flex-1 py-2 text-sm font-medium rounded-md transition-all"
            :class="mode === 'login' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'"
          >
            登录
          </button>
          <button
            v-if="loginMethods.allowRegister"
            @click="mode = 'register'"
            class="flex-1 py-2 text-sm font-medium rounded-md transition-all"
            :class="mode === 'register' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'"
          >
            注册
          </button>
        </div>

        <!-- 登录方式切换 -->
        <div v-if="mode === 'login' && (loginMethods.ldap.enabled || loginMethods.wecom.enabled)" class="flex gap-2 mb-4">
          <button
            v-if="loginMethods.local.enabled"
            @click="authType = 'local'"
            class="flex-1 py-1.5 text-xs font-medium rounded-md transition-all border"
            :class="authType === 'local' ? 'border-primary text-primary bg-primary/5' : 'border-gray-200 dark:border-gray-600 text-text-secondary'"
          >
            账号密码
          </button>
          <button
            v-if="loginMethods.ldap.enabled"
            @click="authType = 'ldap'"
            class="flex-1 py-1.5 text-xs font-medium rounded-md transition-all border"
            :class="authType === 'ldap' ? 'border-primary text-primary bg-primary/5' : 'border-gray-200 dark:border-gray-600 text-text-secondary'"
          >
            LDAP
          </button>
        </div>

        <!-- 登录表单 -->
        <form v-if="mode === 'login'" @submit.prevent="handleLogin" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-text-regular mb-1.5">用户名</label>
            <div class="relative">
              <User class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                v-model="loginForm.username"
                type="text"
                class="input-base pl-10"
                placeholder="请输入用户名"
                required
              />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-regular mb-1.5">密码</label>
            <div class="relative">
              <Lock class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                v-model="loginForm.password"
                :type="showPassword ? 'text' : 'password'"
                class="input-base pl-10 pr-10"
                placeholder="请输入密码"
                required
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
              >
                <Eye v-if="!showPassword" class="w-4 h-4" />
                <EyeOff v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between text-sm">
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="rememberMe" type="checkbox" class="rounded border-gray-300 text-primary focus:ring-primary" />
              <span class="text-text-secondary">记住我</span>
            </label>
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full btn-primary py-2.5 flex items-center justify-center gap-2"
          >
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
            <span>{{ loading ? '登录中...' : '登录' }}</span>
          </button>
        </form>

        <!-- 注册表单 -->
        <form v-else @submit.prevent="handleRegister" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-text-regular mb-1.5">用户名 <span class="text-danger">*</span></label>
            <div class="relative">
              <User class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                v-model="registerForm.username"
                type="text"
                class="input-base pl-10"
                placeholder="请输入用户名"
                required
              />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-regular mb-1.5">显示名称</label>
            <div class="relative">
              <UserCircle class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                v-model="registerForm.displayName"
                type="text"
                class="input-base pl-10"
                placeholder="可选，默认为用户名"
              />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-regular mb-1.5">邮箱</label>
            <div class="relative">
              <Mail class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                v-model="registerForm.email"
                type="email"
                class="input-base pl-10"
                placeholder="可选"
              />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-regular mb-1.5">密码 <span class="text-danger">*</span></label>
            <div class="relative">
              <Lock class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                v-model="registerForm.password"
                :type="showPassword ? 'text' : 'password'"
                class="input-base pl-10 pr-10"
                placeholder="至少6位字符"
                required
                minlength="6"
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
              >
                <Eye v-if="!showPassword" class="w-4 h-4" />
                <EyeOff v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-regular mb-1.5">确认密码 <span class="text-danger">*</span></label>
            <div class="relative">
              <Lock class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                v-model="registerForm.confirmPassword"
                :type="showPassword ? 'text' : 'password'"
                class="input-base pl-10"
                placeholder="再次输入密码"
                required
              />
            </div>
            <p v-if="passwordMismatch" class="text-xs text-danger mt-1">两次输入的密码不一致</p>
          </div>

          <button
            type="submit"
            :disabled="loading || passwordMismatch"
            class="w-full btn-primary py-2.5 flex items-center justify-center gap-2"
          >
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
            <span>{{ loading ? '注册中...' : '注册' }}</span>
          </button>
        </form>

        <!-- 分隔线 -->
        <div class="relative my-6">
          <div class="absolute inset-0 flex items-center">
            <div class="w-full border-t border-gray-200 dark:border-gray-700"></div>
          </div>
          <div class="relative flex justify-center text-sm">
            <span class="px-2 bg-white dark:bg-gray-800 text-text-secondary">其他登录方式</span>
          </div>
        </div>

        <!-- 第三方登录 -->
        <div class="grid grid-cols-3 gap-3">
          <button
            v-if="loginMethods.ldap.enabled"
            @click="authType = 'ldap'; mode = 'login'"
            class="flex items-center justify-center gap-2 py-2 px-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
            :class="{ 'border-primary bg-primary/5': authType === 'ldap' }"
          >
            <Building2 class="w-4 h-4 text-text-secondary" :class="{ 'text-primary': authType === 'ldap' }" />
            <span class="text-xs text-text-secondary">LDAP</span>
          </button>
          <button
            v-if="loginMethods.wecom.enabled"
            @click="handleWeComLogin"
            :disabled="loading"
            class="flex items-center justify-center gap-2 py-2 px-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
          >
            <MessageCircle class="w-4 h-4 text-green-500" />
            <span class="text-xs text-text-secondary">企微</span>
          </button>
          <button
            v-if="loginMethods.sso.enabled"
            class="flex items-center justify-center gap-2 py-2 px-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-all opacity-50 cursor-not-allowed"
          >
            <Shield class="w-4 h-4 text-primary" />
            <span class="text-xs text-text-secondary">SSO</span>
          </button>
        </div>
      </div>

      <!-- 底部信息 -->
      <p class="text-center text-xs text-text-secondary mt-6">
        登录即表示您同意我们的服务条款
      </p>
    </div>

    <!-- Toast 提示 -->
    <Transition name="toast">
      <div
        v-if="toast.show"
        class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium text-white flex items-center gap-2"
        :class="toast.type === 'success' ? 'bg-success' : 'bg-danger'"
      >
        <CheckCircle2 v-if="toast.type === 'success'" class="w-4 h-4" />
        <AlertCircle v-else class="w-4 h-4" />
        {{ toast.message }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  CheckSquare, User, Lock, Eye, EyeOff, Loader2,
  UserCircle, Mail, Building2, MessageCircle, Shield,
  CheckCircle2, AlertCircle
} from 'lucide-vue-next'
import { authApi } from '../api'

const router = useRouter()
const route = useRoute()

const mode = ref<'login' | 'register'>('login')
const authType = ref<'local' | 'ldap'>('local')
const loading = ref(false)
const showPassword = ref(false)
const rememberMe = ref(false)

// 登录方式配置
const loginMethods = ref({
  local: { enabled: true },
  ldap: { enabled: false },
  wecom: { enabled: false },
  sso: { enabled: false },
  allowRegister: true,
  defaultAuthType: 'local'
})

const loginForm = ref({
  username: '',
  password: ''
})

const registerForm = ref({
  username: '',
  displayName: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const passwordMismatch = computed(() => {
  return registerForm.value.confirmPassword &&
    registerForm.value.password !== registerForm.value.confirmPassword
})

const toast = ref({ show: false, message: '', type: 'success' as 'success' | 'error' })

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = { show: true, message, type }
  setTimeout(() => { toast.value.show = false }, 3000)
}

// 加载登录方式配置
async function loadLoginMethods() {
  try {
    const res = await authApi.getLoginMethods()
    if (res.success) {
      loginMethods.value = res.data
      // 如果默认是ldap且启用了，切换到ldap
      if (res.data.defaultAuthType === 'ldap' && res.data.ldap.enabled) {
        authType.value = 'ldap'
      }
    }
  } catch (err) {
    console.error('加载登录方式失败:', err)
  }
}

// 企业微信登录
async function handleWeComLogin() {
  try {
    const res = await authApi.getWeComLoginUrl()
    if (res.success && res.data.url) {
      // 在新窗口打开企业微信扫码页面
      const width = 600
      const height = 600
      const left = (window.screen.width - width) / 2
      const top = (window.screen.height - height) / 2
      window.open(
        res.data.url,
        'wecom_login',
        `width=${width},height=${height},left=${left},top=${top}`
      )
    } else {
      showToast('企业微信登录配置不完整', 'error')
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || '企业微信登录失败', 'error')
  }
}

// 处理企业微信回调
async function handleWeComCallback(code: string) {
  loading.value = true
  try {
    const res = await authApi.weComCallback(code)
    if (res.success) {
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      showToast('登录成功')
      window.dispatchEvent(new StorageEvent('storage', { key: 'user' }))
      router.push('/')
    }
  } catch (error: any) {
    showToast(error.response?.data?.message || '登录失败', 'error')
  } finally {
    loading.value = false
  }
}

async function handleLogin() {
  if (!loginForm.value.username || !loginForm.value.password) {
    showToast('请输入用户名和密码', 'error')
    return
  }

  loading.value = true
  try {
    // 根据登录类型选择接口
    const loginApi = authType.value === 'ldap' ? authApi.loginLDAP : authApi.login
    const res = await loginApi({
      username: loginForm.value.username,
      password: loginForm.value.password
    })

    if (res.success) {
      // 保存 Token
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))

      // 记住我
      if (rememberMe.value) {
        localStorage.setItem('rememberMe', 'true')
        localStorage.setItem('savedUsername', loginForm.value.username)
      } else {
        localStorage.removeItem('rememberMe')
        localStorage.removeItem('savedUsername')
      }

      showToast('登录成功')

      // 立即触发 storage 事件通知 App.vue 更新用户信息
      window.dispatchEvent(new StorageEvent('storage', { key: 'user' }))

      // 直接跳转，不需要延迟
      router.push('/')
    }
  } catch (error: any) {
    showToast(error.response?.data?.message || '登录失败', 'error')
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  if (!registerForm.value.username || !registerForm.value.password) {
    showToast('请填写必填项', 'error')
    return
  }

  if (registerForm.value.password.length < 6) {
    showToast('密码长度至少6位', 'error')
    return
  }

  if (registerForm.value.password !== registerForm.value.confirmPassword) {
    showToast('两次输入的密码不一致', 'error')
    return
  }

  loading.value = true
  try {
    const res = await authApi.register({
      username: registerForm.value.username,
      password: registerForm.value.password,
      email: registerForm.value.email || undefined,
      displayName: registerForm.value.displayName || undefined
    })

    if (res.success) {
      // 自动登录
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))

      showToast('注册成功')

      // 立即触发 storage 事件通知 App.vue 更新用户信息
      window.dispatchEvent(new StorageEvent('storage', { key: 'user' }))

      // 直接跳转
      router.push('/')
    }
  } catch (error: any) {
    showToast(error.response?.data?.message || '注册失败', 'error')
  } finally {
    loading.value = false
  }
}

// 监听企业微信登录消息
function handleMessage(event: MessageEvent) {
  if (event.data?.type === 'wecom_login') {
    const { code } = event.data
    if (code) {
      handleWeComCallback(code)
    }
  }
}

// 页面加载时检查记住我
onMounted(() => {
  loadLoginMethods()

  const savedRemember = localStorage.getItem('rememberMe')
  if (savedRemember === 'true') {
    rememberMe.value = true
    loginForm.value.username = localStorage.getItem('savedUsername') || ''
  }

  // 如果已登录，跳转到首页
  const token = localStorage.getItem('token')
  if (token) {
    router.push('/')
    return
  }

  // 检查URL参数（企业微信回调）
  const code = route.query.code as string
  if (code) {
    handleWeComCallback(code)
  }

  // 监听消息
  window.addEventListener('message', handleMessage)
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

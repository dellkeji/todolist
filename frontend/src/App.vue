<template>
  <div class="min-h-screen bg-bg dark:bg-bg-dark transition-colors duration-300">
    <!-- 顶部导航栏 -->
    <header v-if="!isLoginPage" class="fixed top-0 left-0 right-0 z-50 bg-white dark:bg-bg-dark-card border-b border-gray-100 dark:border-border-dark shadow-sm transition-colors duration-300">
      <div class="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <!-- Logo + 标题 -->
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
            <CheckSquare class="w-4.5 h-4.5 text-white" :size="18" />
          </div>
          <span class="text-base font-semibold text-text-primary dark:text-text-dark-primary">每日 TodoList</span>
        </div>

        <div class="flex items-center gap-2">
          <!-- 导航链接 -->
          <nav class="flex items-center gap-1">
            <router-link
              to="/"
              class="nav-link"
              :class="{ 'nav-link-active': $route.path === '/' }"
            >
              <LayoutList :size="16" />
              <span>任务</span>
            </router-link>
            <router-link
              to="/reminders"
              class="nav-link"
              :class="{ 'nav-link-active': $route.path === '/reminders' }"
            >
              <AlarmClock :size="16" />
              <span>提醒</span>
            </router-link>
            <router-link
              to="/settings"
              class="nav-link"
              :class="{ 'nav-link-active': $route.path === '/settings' }"
            >
              <Settings2 :size="16" />
              <span>设置</span>
            </router-link>
            <router-link
              v-if="isAdmin"
              to="/admin"
              class="nav-link"
              :class="{ 'nav-link-active': $route.path === '/admin' }"
            >
              <Shield :size="16" />
              <span>管理</span>
            </router-link>
          </nav>

          <!-- 分隔线 -->
          <div class="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1"></div>

          <!-- 用户信息 -->
          <div class="flex items-center gap-2 user-menu">
            <div class="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer" @click="showUserMenu = !showUserMenu">
              <div class="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                <User class="w-4 h-4 text-primary" />
              </div>
              <span class="text-sm text-text-regular dark:text-text-dark-regular hidden sm:block">{{ userDisplayName }}</span>
              <ChevronDown :size="14" class="text-text-secondary" />
            </div>

            <!-- 用户菜单 -->
            <Transition name="dropdown">
              <div v-if="showUserMenu" class="absolute right-4 top-14 mt-1 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 py-1 z-50">
                <div class="px-4 py-2 border-b border-gray-100 dark:border-gray-700">
                  <p class="text-sm font-medium text-text-primary dark:text-text-dark-primary">{{ userDisplayName }}</p>
                  <p class="text-xs text-text-secondary">{{ user?.username }}</p>
                </div>
                <button
                  @click="logout"
                  class="w-full px-4 py-2 text-left text-sm text-danger hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"
                >
                  <LogOut :size="14" />
                  退出登录
                </button>
              </div>
            </Transition>
          </div>

          <!-- 主题切换 -->
          <button
            @click="toggleTheme"
            class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            :title="isDark ? '切换到亮色模式' : '切换到暗色模式'"
          >
            <Sun v-if="isDark" :size="18" class="text-yellow-400" />
            <Moon v-else :size="18" class="text-gray-500" />
          </button>
        </div>
      </div>
    </header>

    <!-- 主内容区 -->
    <main :class="{ 'pt-14': !isLoginPage }">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CheckSquare, LayoutList, Settings2, AlarmClock, Sun, Moon, User, ChevronDown, LogOut, Shield } from 'lucide-vue-next'
import type { User as UserType } from './types'

const route = useRoute()
const router = useRouter()

const isDark = ref(false)
const showUserMenu = ref(false)
const user = ref<UserType | null>(null)

const isLoginPage = computed(() => route.path === '/login')

const userDisplayName = computed(() => {
  return user.value?.displayName || user.value?.username || '用户'
})

const isAdmin = computed(() => {
  return user.value?.role === 'admin'
})

// 切换主题
function toggleTheme() {
  isDark.value = !isDark.value
  updateTheme()
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
}

// 更新主题
function updateTheme() {
  if (isDark.value) {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
}

// 登出
function logout() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  showUserMenu.value = false
  router.push('/login')
}

// 点击外部关闭菜单
function handleClickOutside(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (!target.closest('.user-menu')) {
    showUserMenu.value = false
  }
}

// 加载用户信息
function loadUserInfo() {
  const savedUser = localStorage.getItem('user')
  if (savedUser) {
    try {
      user.value = JSON.parse(savedUser)
    } catch {
      user.value = null
    }
  } else {
    user.value = null
  }
}

// 初始化
onMounted(() => {
  // 主题
  const savedTheme = localStorage.getItem('theme')
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches

  if (savedTheme) {
    isDark.value = savedTheme === 'dark'
  } else {
    isDark.value = prefersDark
  }
  updateTheme()

  // 用户信息
  loadUserInfo()

  // 监听存储变化（多标签页同步）
  window.addEventListener('storage', (e) => {
    if (e.key === 'user') {
      loadUserInfo()
    }
  })

  // 监听点击外部
  document.addEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.nav-link {
  @apply flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-text-regular dark:text-text-dark-regular font-medium transition-all duration-200 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-text-primary dark:hover:text-text-dark-primary cursor-pointer no-underline;
}

.nav-link-active {
  @apply bg-blue-50 dark:bg-blue-900/30 text-primary;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>

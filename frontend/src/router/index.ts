import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import TaskList from '../views/TaskList.vue'
import Settings from '../views/Settings.vue'
import Reminders from '../views/Reminders.vue'
import Backup from '../views/Backup.vue'
import Login from '../views/Login.vue'
import Admin from '../views/Admin.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: Login,
    meta: { public: true }
  },
  {
    path: '/',
    name: 'home',
    component: TaskList,
    meta: { requiresAuth: true }
  },
  {
    path: '/reminders',
    name: 'reminders',
    component: Reminders,
    meta: { requiresAuth: true }
  },
  {
    path: '/settings',
    name: 'settings',
    component: Settings,
    meta: { requiresAuth: true }
  },
  {
    path: '/backup',
    name: 'backup',
    component: Backup,
    meta: { requiresAuth: true }
  },
  {
    path: '/admin',
    name: 'admin',
    component: Admin,
    meta: { requiresAuth: true, requiresAdmin: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const isAuthenticated = !!token
  const userStr = localStorage.getItem('user')
  let user: any = null
  if (userStr) {
    try {
      user = JSON.parse(userStr)
    } catch {}
  }
  const isAdmin = user?.role === 'admin'

  // 需要登录但未登录，跳转到登录页
  if (to.meta.requiresAuth && !isAuthenticated) {
    next('/login')
    return
  }

  // 需要管理员权限但非管理员
  if (to.meta.requiresAdmin && !isAdmin) {
    next('/')
    return
  }

  // 已登录但访问登录页，跳转到首页
  if (to.meta.public && isAuthenticated) {
    next('/')
    return
  }

  next()
})

export default router

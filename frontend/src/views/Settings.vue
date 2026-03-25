<template>
  <div class="max-w-2xl mx-auto px-4 py-6">
    <!-- 页面标题 -->
    <div class="mb-6">
      <h1 class="text-lg font-semibold text-text-primary">系统设置</h1>
      <p class="text-sm text-text-secondary mt-1">配置提醒方式和定时任务</p>
    </div>

    <!-- 通知方式配置 -->
    <div class="card p-5 mb-4">
      <div class="flex items-center gap-2.5 mb-4">
        <div class="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
          <Bell :size="16" class="text-blue-600" />
        </div>
        <div>
          <h2 class="text-sm font-semibold text-text-primary">通知方式</h2>
          <p class="text-xs text-text-secondary">选择接收提醒的方式（可多选）</p>
        </div>
      </div>

      <div class="space-y-3">
        <!-- Windows 桌面通知 -->
        <label class="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50/50 cursor-pointer transition-all">
          <div class="flex items-center gap-3">
            <input
              v-model="form.enable_desktop_notify"
              type="checkbox"
              class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
            <div>
              <span class="text-sm font-medium text-text-primary">Windows 桌面通知</span>
              <p class="text-xs text-text-secondary">通过系统弹窗接收提醒（需要保持电脑开机）</p>
            </div>
          </div>
          <Monitor :size="20" class="text-gray-400" />
        </label>

        <!-- 企业微信通知 -->
        <label class="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-green-300 hover:bg-green-50/50 cursor-pointer transition-all">
          <div class="flex items-center gap-3">
            <input
              v-model="form.enable_wecom_notify"
              type="checkbox"
              class="w-4 h-4 text-green-600 rounded focus:ring-green-500"
            />
            <div>
              <span class="text-sm font-medium text-text-primary">企业微信通知</span>
              <p class="text-xs text-text-secondary">通过群机器人 Webhook 接收提醒</p>
            </div>
          </div>
          <MessageSquare :size="20" class="text-gray-400" />
        </label>
      </div>
    </div>

    <!-- 企业微信配置（条件显示） -->
    <div v-if="form.enable_wecom_notify" class="card p-5 mb-4">
      <div class="flex items-center gap-2.5 mb-4">
        <div class="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
          <MessageSquare :size="16" class="text-green-600" />
        </div>
        <div>
          <h2 class="text-sm font-semibold text-text-primary">企业微信配置</h2>
          <p class="text-xs text-text-secondary">通过群机器人 Webhook 接收提醒消息</p>
        </div>
      </div>

      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-regular mb-1.5">
            Webhook URL <span class="text-danger">*</span>
          </label>
          <input
            v-model="form.webhook_url"
            type="url"
            class="input-base"
            placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..."
          />
          <p class="text-xs text-text-secondary mt-1.5">
            在企业微信群中添加群机器人，复制其 Webhook 地址粘贴到此处
          </p>
        </div>

        <!-- 如何获取 Webhook -->
        <div class="bg-blue-50 rounded-xl p-4">
          <div class="flex items-start gap-2">
            <Info :size="15" class="text-primary mt-0.5 flex-shrink-0" />
            <div class="text-xs text-text-regular space-y-1">
              <p class="font-medium text-text-primary">如何获取企业微信机器人 Webhook？</p>
              <ol class="list-decimal list-inside space-y-0.5 text-text-secondary">
                <li>打开企业微信，进入目标群聊</li>
                <li>点击右上角「...」→「群机器人」→「添加」</li>
                <li>创建自定义机器人，复制 Webhook 地址</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 提醒时间配置 -->
    <div class="card p-5 mb-4">
      <div class="flex items-center gap-2.5 mb-4">
        <div class="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
          <Clock :size="16" class="text-orange-500" />
        </div>
        <div>
          <h2 class="text-sm font-semibold text-text-primary">提醒时间</h2>
          <p class="text-xs text-text-secondary">设置每日提醒的发送时间</p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-text-regular mb-1.5">
            <Sun :size="13" class="inline mr-1 text-orange-400" />
            早间提醒
          </label>
          <input
            v-model="form.morning_reminder"
            type="time"
            class="input-base"
          />
          <p class="text-xs text-text-secondary mt-1">提醒设置今日任务</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-regular mb-1.5">
            <Moon :size="13" class="inline mr-1 text-indigo-400" />
            晚间提醒
          </label>
          <input
            v-model="form.evening_reminder"
            type="time"
            class="input-base"
          />
          <p class="text-xs text-text-secondary mt-1">检查任务完成情况</p>
        </div>
      </div>
    </div>

    <!-- 测试提醒 -->
    <div class="card p-5 mb-6">
      <div class="flex items-center gap-2.5 mb-4">
        <div class="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center">
          <Send :size="16" class="text-purple-500" />
        </div>
        <div>
          <h2 class="text-sm font-semibold text-text-primary">测试提醒</h2>
          <p class="text-xs text-text-secondary">立即发送一条测试提醒</p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <!-- 测试桌面通知 -->
        <button
          @click="testDesktopNotify"
          :disabled="testing"
          class="btn-secondary flex items-center gap-1.5 text-sm disabled:opacity-50"
          v-if="form.enable_desktop_notify"
        >
          <Monitor :size="14" class="text-blue-500" />
          测试桌面通知
        </button>

        <!-- 测试企业微信 -->
        <button
          @click="testWeComNotify"
          :disabled="testing || !form.webhook_url"
          class="btn-secondary flex items-center gap-1.5 text-sm disabled:opacity-50"
          v-if="form.enable_wecom_notify"
        >
          <MessageSquare :size="14" class="text-green-500" />
          测试企业微信
        </button>

        <span v-if="!form.enable_desktop_notify && !form.enable_wecom_notify" class="text-xs text-text-secondary">
          请先开启至少一种通知方式
        </span>
      </div>
    </div>

    <!-- 数据备份入口 -->
    <div class="card p-5 mb-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
            <Database :size="16" class="text-gray-600 dark:text-gray-400" />
          </div>
          <div>
            <h2 class="text-sm font-semibold text-text-primary dark:text-text-dark-primary">数据备份</h2>
            <p class="text-xs text-text-secondary dark:text-text-dark-secondary">导出或导入您的任务数据</p>
          </div>
        </div>
        <router-link to="/backup" class="btn-secondary text-sm">
          前往备份
        </router-link>
      </div>
    </div>

    <!-- 保存按钮 -->
    <div class="flex items-center justify-end gap-3">
      <button class="btn-secondary" @click="loadConfig">重置</button>
      <button
        class="btn-primary flex items-center gap-1.5"
        :disabled="saving"
        @click="saveConfig"
      >
        <Loader2 v-if="saving" :size="14" class="animate-spin" />
        <Save v-else :size="14" />
        {{ saving ? '保存中...' : '保存配置' }}
      </button>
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
import { ref, onMounted } from 'vue'
import {
  MessageSquare, Clock, Bell, Info, Sun, Moon,
  Save, Loader2, CheckCircle2, AlertCircle, Monitor, Send, Database
} from 'lucide-vue-next'
import { configApi } from '../api'

const form = ref({
  webhook_url: '',
  morning_reminder: '09:30',
  evening_reminder: '19:00',
  enable_desktop_notify: true,
  enable_wecom_notify: false
})

const saving = ref(false)
const testing = ref(false)
const toast = ref({ show: false, message: '', type: 'success' as 'success' | 'error' })

async function loadConfig() {
  const res = await configApi.getAll()
  if (res.success && res.data) {
    form.value.webhook_url = res.data.webhook_url || ''
    form.value.morning_reminder = res.data.morning_reminder || '09:30'
    form.value.evening_reminder = res.data.evening_reminder || '19:00'
    form.value.enable_desktop_notify = res.data.enable_desktop_notify !== 'false'
    form.value.enable_wecom_notify = res.data.enable_wecom_notify === 'true'
  }
}

async function saveConfig() {
  saving.value = true
  const res = await configApi.batchUpdate({
    webhook_url: form.value.webhook_url,
    morning_reminder: form.value.morning_reminder,
    evening_reminder: form.value.evening_reminder,
    enable_desktop_notify: form.value.enable_desktop_notify.toString(),
    enable_wecom_notify: form.value.enable_wecom_notify.toString()
  })
  saving.value = false
  if (res.success) {
    showToast('配置已保存')
  } else {
    showToast('保存失败，请重试', 'error')
  }
}

async function testDesktopNotify() {
  testing.value = true
  // 保存配置
  await configApi.batchUpdate({
    enable_desktop_notify: 'true'
  })
  // 调用后端测试接口
  const res = await configApi.testReminder('morning')
  testing.value = false
  if (res.success) {
    showToast('桌面通知已发送（请查看系统右下角弹窗）')
  } else {
    showToast('发送失败，请重试', 'error')
  }
}

async function testWeComNotify() {
  if (!form.value.webhook_url) {
    showToast('请先配置 Webhook URL', 'error')
    return
  }
  testing.value = true
  // 先保存配置
  await configApi.batchUpdate({
    webhook_url: form.value.webhook_url,
    enable_wecom_notify: 'true'
  })
  const res = await configApi.testReminder('morning')
  testing.value = false
  if (res.success) {
    showToast('企业微信通知已发送！')
  } else {
    showToast(res.message || '发送失败，请检查 Webhook URL', 'error')
  }
}

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = { show: true, message, type }
  setTimeout(() => { toast.value.show = false }, 2500)
}

onMounted(loadConfig)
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

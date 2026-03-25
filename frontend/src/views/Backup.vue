<template>
  <div class="max-w-2xl mx-auto px-4 py-6">
    <div class="mb-6">
      <h1 class="text-lg font-semibold text-text-primary dark:text-text-dark-primary">数据备份</h1>
      <p class="text-sm text-text-secondary dark:text-text-dark-secondary mt-0.5">导出和导入您的任务数据</p>
    </div>

    <!-- 导出 -->
    <div class="card p-5 mb-4">
      <div class="flex items-center gap-2.5 mb-4">
        <div class="w-8 h-8 rounded-lg bg-green-50 dark:bg-green-900/30 flex items-center justify-center">
          <Download :size="16" class="text-green-600 dark:text-green-400" />
        </div>
        <div>
          <h2 class="text-sm font-semibold text-text-primary dark:text-text-dark-primary">导出数据</h2>
          <p class="text-xs text-text-secondary dark:text-text-dark-secondary">将所有任务、提醒和配置导出为 JSON 文件</p>
        </div>
      </div>

      <button @click="exportData" :disabled="exporting" class="btn-primary flex items-center gap-1.5 text-sm">
        <Loader2 v-if="exporting" :size="14" class="animate-spin" />
        <Download v-else :size="14" />
        {{ exporting ? '导出中...' : '导出数据' }}
      </button>
    </div>

    <!-- 导入 -->
    <div class="card p-5 mb-4">
      <div class="flex items-center gap-2.5 mb-4">
        <div class="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
          <Upload :size="16" class="text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <h2 class="text-sm font-semibold text-text-primary dark:text-text-dark-primary">导入数据</h2>
          <p class="text-xs text-text-secondary dark:text-text-dark-secondary">从 JSON 文件恢复数据（会覆盖现有数据）</p>
        </div>
      </div>

      <div class="space-y-3">
        <input
          ref="fileInput"
          type="file"
          accept=".json"
          class="hidden"
          @change="handleFileSelect"
        />
        <button @click="triggerFileInput" class="btn-secondary flex items-center gap-1.5 text-sm">
          <Upload :size="14" />
          选择文件
        </button>
        <p v-if="selectedFile" class="text-sm text-text-primary dark:text-text-dark-primary">
          已选择: {{ selectedFile }}
        </p>
        <button
          v-if="selectedFile"
          @click="importData"
          :disabled="importing"
          class="btn-primary flex items-center gap-1.5 text-sm"
        >
          <Loader2 v-if="importing" :size="14" class="animate-spin" />
          <Upload v-else :size="14" />
          {{ importing ? '导入中...' : '确认导入' }}
        </button>
      </div>
    </div>

    <!-- 提示 -->
    <div class="card p-4 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
      <div class="flex items-start gap-2">
        <AlertTriangle :size="16" class="text-yellow-600 dark:text-yellow-500 mt-0.5 flex-shrink-0" />
        <div class="text-xs text-yellow-800 dark:text-yellow-200 space-y-1">
          <p class="font-medium">温馨提示</p>
          <ul class="list-disc list-inside space-y-0.5">
            <li>导入数据会<strong>完全覆盖</strong>现有数据，请谨慎操作</li>
            <li>建议导入前先导出当前数据作为备份</li>
            <li>任务数据会完全覆盖，提醒配置也会被覆盖</li>
          </ul>
        </div>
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
import { ref } from 'vue'
import { Download, Upload, Loader2, AlertTriangle, CheckCircle2, AlertCircle } from 'lucide-vue-next'
import { backupApi } from '../api'

const fileInput = ref<HTMLInputElement | null>(null)
const selectedFile = ref('')
const exporting = ref(false)
const importing = ref(false)
const toast = ref({ show: false, message: '', type: 'success' as 'success' | 'error' })

function triggerFileInput() {
  fileInput.value?.click()
}

async function handleFileSelect(e: Event) {
  const target = e.target as HTMLInputElement
  if (target.files && target.files[0]) {
    selectedFile.value = target.files[0].name
  }
}

async function exportData() {
  exporting.value = true
  try {
    const response = await backupApi.exportData()
    const blob = new Blob([response.data as any], { type: 'application/json' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `todolist-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    window.URL.revokeObjectURL(url)
    showToast('数据导出成功！')
  } catch (e) {
    showToast('导出失败，请重试', 'error')
  } finally {
    exporting.value = false
  }
}

async function importData() {
  if (!fileInput.value?.files?.[0]) return

  importing.value = true
  try {
    const file = fileInput.value.files[0]
    const text = await file.text()
    const data = JSON.parse(text)

    const res = await backupApi.importData(data)
    if (res.success) {
      showToast('数据导入成功！')
      selectedFile.value = ''
      if (fileInput.value) fileInput.value.value = ''
    } else {
      showToast(res.message || '导入失败', 'error')
    }
  } catch (e) {
    showToast('文件格式错误，请选择正确的 JSON 文件', 'error')
  } finally {
    importing.value = false
  }
}

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = { show: true, message, type }
  setTimeout(() => { toast.value.show = false }, 2500)
}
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

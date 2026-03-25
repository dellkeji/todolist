<template>
  <div class="max-w-3xl mx-auto px-4 py-6">
    <!-- 日期选择 & 统计头部 -->
    <div class="card p-5 mb-5">
      <div class="flex items-center justify-between flex-wrap gap-3">
        <!-- 日期导航 -->
        <div class="flex items-center gap-2">
          <button
            @click="changeDate(-1)"
            class="w-8 h-8 rounded-lg flex items-center justify-center text-text-secondary hover:bg-gray-100 transition-all cursor-pointer border-0 bg-transparent"
          >
            <ChevronLeft :size="18" />
          </button>
          <div class="text-center">
            <input
              type="date"
              v-model="selectedDate"
              @change="loadTasks"
              class="text-base font-semibold text-text-primary bg-transparent border-0 outline-none cursor-pointer text-center"
            />
            <p class="text-xs text-text-secondary mt-0.5">{{ dateLabel }}</p>
          </div>
          <button
            @click="changeDate(1)"
            class="w-8 h-8 rounded-lg flex items-center justify-center text-text-secondary hover:bg-gray-100 transition-all cursor-pointer border-0 bg-transparent"
          >
            <ChevronRight :size="18" />
          </button>
        </div>

        <!-- 统计数据 -->
        <div class="flex items-center gap-4">
          <div class="text-center">
            <div class="text-xl font-bold text-text-primary">{{ tasks.length }}</div>
            <div class="text-xs text-text-secondary">全部</div>
          </div>
          <div class="w-px h-8 bg-gray-200" />
          <div class="text-center">
            <div class="text-xl font-bold text-success">{{ completedCount }}</div>
            <div class="text-xs text-text-secondary">已完成</div>
          </div>
          <div class="w-px h-8 bg-gray-200" />
          <div class="text-center">
            <div class="text-xl font-bold text-warning">{{ uncompletedCount }}</div>
            <div class="text-xs text-text-secondary">未完成</div>
          </div>
        </div>

        <!-- 新建按钮 -->
        <button class="btn-primary flex items-center gap-1.5" @click="openCreate">
          <Plus :size="16" />
          新建任务
        </button>
      </div>

      <!-- 进度条 -->
      <div v-if="tasks.length > 0" class="mt-4">
        <div class="flex items-center justify-between text-xs text-text-secondary mb-1.5">
          <span>完成进度</span>
          <span>{{ completedCount }}/{{ tasks.length }}</span>
        </div>
        <div class="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            class="h-full bg-gradient-to-r from-primary to-green-400 rounded-full transition-all duration-500"
            :style="{ width: progressPercent + '%' }"
          />
        </div>
      </div>
    </div>

    <!-- 今日快速跳转 -->
    <div v-if="selectedDate !== todayStr" class="mb-4 flex justify-center">
      <button
        class="flex items-center gap-1.5 text-sm text-primary hover:text-primary-dark transition-colors cursor-pointer border-0 bg-transparent"
        @click="goToday"
      >
        <CalendarDays :size="14" />
        返回今天
      </button>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="flex flex-col items-center py-16 text-text-secondary">
      <Loader2 class="animate-spin mb-3" :size="28" />
      <span class="text-sm">加载中...</span>
    </div>

    <!-- 任务列表 -->
    <div v-else-if="tasks.length > 0" class="space-y-3">
      <!-- 未完成任务 -->
      <div v-if="uncompletedTasks.length > 0">
        <div class="flex items-center gap-2 mb-2 px-1">
          <div class="w-2 h-2 rounded-full bg-warning" />
          <span class="text-xs font-medium text-text-secondary">未完成 ({{ uncompletedTasks.length }})</span>
        </div>
        <div class="space-y-2">
          <TaskCard
            v-for="task in uncompletedTasks"
            :key="task.id"
            :task="task"
            @toggle="toggleTask"
            @edit="openEdit"
            @delete="deleteTask"
          />
        </div>
      </div>

      <!-- 已完成任务 -->
      <div v-if="completedTasks.length > 0" class="mt-4">
        <button
          class="flex items-center gap-2 mb-2 px-1 cursor-pointer border-0 bg-transparent w-full text-left"
          @click="showCompleted = !showCompleted"
        >
          <div class="w-2 h-2 rounded-full bg-success" />
          <span class="text-xs font-medium text-text-secondary">已完成 ({{ completedTasks.length }})</span>
          <ChevronDown
            :size="13"
            class="text-text-secondary transition-transform"
            :class="{ 'rotate-180': showCompleted }"
          />
        </button>
        <div v-if="showCompleted" class="space-y-2">
          <TaskCard
            v-for="task in completedTasks"
            :key="task.id"
            :task="task"
            @toggle="toggleTask"
            @edit="openEdit"
            @delete="deleteTask"
          />
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="flex flex-col items-center py-20">
      <div class="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
        <ClipboardList :size="32" class="text-primary opacity-70" />
      </div>
      <h3 class="text-base font-medium text-text-regular mb-1.5">今天还没有任务</h3>
      <p class="text-sm text-text-secondary mb-5">点击新建任务，开始规划你的一天</p>
      <button class="btn-primary flex items-center gap-1.5" @click="openCreate">
        <Plus :size="16" />
        创建第一个任务
      </button>
    </div>

    <!-- 任务表单弹窗 -->
    <TaskModal
      v-model="showModal"
      :task="editingTask"
      :date="selectedDate"
      @submit="handleSubmit"
    />

    <!-- Toast 提示 -->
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
import { ref, computed, onMounted } from 'vue'
import dayjs from 'dayjs'
import {
  Plus, ChevronLeft, ChevronRight, CalendarDays,
  ClipboardList, Loader2, ChevronDown, CheckCircle2, AlertCircle
} from 'lucide-vue-next'
import TaskCard from '../components/TaskCard.vue'
import TaskModal from '../components/TaskModal.vue'
import { taskApi } from '../api'
import type { Task } from '../types'

const todayStr = dayjs().format('YYYY-MM-DD')
const selectedDate = ref(todayStr)
const tasks = ref<Task[]>([])
const loading = ref(false)
const showModal = ref(false)
const editingTask = ref<Task | null>(null)
const showCompleted = ref(true)

const toast = ref({ show: false, message: '', type: 'success' as 'success' | 'error' })

const dateLabel = computed(() => {
  const d = dayjs(selectedDate.value)
  const today = dayjs(todayStr)
  if (d.isSame(today, 'day')) return '今天'
  if (d.isSame(today.subtract(1, 'day'), 'day')) return '昨天'
  if (d.isSame(today.add(1, 'day'), 'day')) return '明天'
  return d.format('YYYY年M月D日')
})

const completedTasks = computed(() => tasks.value.filter(t => t.completed === 1))
const uncompletedTasks = computed(() => tasks.value.filter(t => t.completed === 0))
const completedCount = computed(() => completedTasks.value.length)
const uncompletedCount = computed(() => uncompletedTasks.value.length)
const progressPercent = computed(() =>
  tasks.value.length ? Math.round((completedCount.value / tasks.value.length) * 100) : 0
)

async function loadTasks() {
  loading.value = true
  const res = await taskApi.getByDate(selectedDate.value)
  if (res.success) tasks.value = res.data || []
  loading.value = false
}

function changeDate(delta: number) {
  selectedDate.value = dayjs(selectedDate.value).add(delta, 'day').format('YYYY-MM-DD')
  loadTasks()
}

function goToday() {
  selectedDate.value = todayStr
  loadTasks()
}

function openCreate() {
  editingTask.value = null
  showModal.value = true
}

function openEdit(task: Task) {
  editingTask.value = task
  showModal.value = true
}

async function handleSubmit(data: { title: string; content: string; date: string }) {
  if (editingTask.value) {
    const res = await taskApi.update(editingTask.value.id, data)
    if (res.success) {
      showToast('任务已更新')
      await loadTasks()
    }
  } else {
    const res = await taskApi.create(data)
    if (res.success) {
      showToast('任务已创建')
      await loadTasks()
    }
  }
  showModal.value = false
}

async function toggleTask(id: number) {
  await taskApi.toggle(id)
  await loadTasks()
}

async function deleteTask(id: number) {
  if (!confirm('确认删除该任务？')) return
  const res = await taskApi.delete(id)
  if (res.success) {
    showToast('任务已删除')
    await loadTasks()
  }
}

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = { show: true, message, type }
  setTimeout(() => { toast.value.show = false }, 2500)
}

onMounted(loadTasks)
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

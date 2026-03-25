<template>
  <div class="max-w-2xl mx-auto px-4 py-6">
    <!-- 页面标题 -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-lg font-semibold text-text-primary">自定义提醒</h1>
        <p class="text-sm text-text-secondary mt-0.5">设置每日固定时间的个人提醒</p>
      </div>
      <button @click="openCreate" class="btn-primary flex items-center gap-1.5 text-sm">
        <Plus :size="15" />
        新增提醒
      </button>
    </div>

    <!-- 空状态 -->
    <div v-if="reminders.length === 0" class="card p-12 text-center">
      <div class="w-14 h-14 bg-orange-50 dark:bg-orange-900/30 rounded-2xl flex items-center justify-center mx-auto mb-3">
        <AlarmClock :size="28" class="text-orange-400" />
      </div>
      <p class="text-text-primary font-medium mb-1">还没有自定义提醒</p>
      <p class="text-sm text-text-secondary mb-4">添加提醒，比如「点外卖」「喝水」「站起来活动一下」</p>
      <button @click="openCreate" class="btn-primary text-sm">
        <Plus :size="14" class="inline mr-1" />
        添加第一条提醒
      </button>
    </div>

    <!-- 提醒列表 -->
    <div v-else class="space-y-3">
      <!-- 快捷模板 -->
      <div class="card p-4 mb-4">
        <p class="text-xs font-medium text-text-secondary mb-2.5">💡 快捷添加</p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="tpl in templates"
            :key="tpl.title"
            @click="applyTemplate(tpl)"
            class="px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-700 dark:text-gray-200 hover:bg-primary/10 hover:text-primary border border-gray-200 dark:border-gray-600 hover:border-primary/30 rounded-lg transition-all"
          >
            {{ tpl.icon }} {{ tpl.title }}
          </button>
        </div>
      </div>

      <!-- 每条提醒 -->
      <div
        v-for="reminder in reminders"
        :key="reminder.id"
        class="card p-4 flex items-center gap-4 transition-all"
        :class="{ 'opacity-50': !reminder.enabled }"
      >
        <!-- 时间 -->
        <div class="flex-shrink-0 text-center min-w-[52px]">
          <div class="text-xl font-bold text-primary leading-none">{{ reminder.time }}</div>
          <div class="text-xs text-text-secondary mt-0.5">{{ formatDays(reminder.days) }}</div>
        </div>

        <!-- 内容 -->
        <div class="flex-1 min-w-0">
          <div class="font-medium text-text-primary text-sm truncate">{{ reminder.title }}</div>
          <div v-if="reminder.message" class="text-xs text-text-secondary truncate mt-0.5">{{ reminder.message }}</div>
        </div>

        <!-- 操作区 -->
        <div class="flex items-center gap-2 flex-shrink-0">
          <!-- 开关 -->
          <button
            @click="toggleReminder(reminder)"
            class="relative w-10 h-5.5 rounded-full transition-colors duration-200 focus:outline-none"
            :class="reminder.enabled ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'"
            style="height:22px; width:40px;"
          >
            <span
              class="absolute top-0.5 left-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-transform duration-200"
              :class="reminder.enabled ? 'translate-x-[18px]' : 'translate-x-0'"
              style="width:18px; height:18px;"
            ></span>
          </button>

          <!-- 编辑 -->
          <button @click="openEdit(reminder)" class="p-1.5 text-text-secondary hover:text-primary hover:bg-primary/10 rounded-lg transition-all">
            <Pencil :size="14" />
          </button>

          <!-- 删除 -->
          <button @click="deleteReminder(reminder)" class="p-1.5 text-text-secondary hover:text-danger hover:bg-danger/10 rounded-lg transition-all">
            <Trash2 :size="14" />
          </button>
        </div>
      </div>
    </div>

    <!-- 提醒卡片（有提醒时也显示快捷模板） -->
    <div v-if="reminders.length > 0" class="card p-4 mt-4">
      <p class="text-xs font-medium text-text-secondary mb-2.5">💡 快捷添加</p>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="tpl in templates"
          :key="tpl.title"
          @click="applyTemplate(tpl)"
          class="px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-700 dark:text-gray-200 hover:bg-primary/10 hover:text-primary border border-gray-200 dark:border-gray-600 hover:border-primary/30 rounded-lg transition-all"
        >
          {{ tpl.icon }} {{ tpl.title }}
        </button>
      </div>
    </div>

    <!-- 新增/编辑对话框 -->
    <Transition name="modal">
      <div v-if="modalVisible" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/30 backdrop-blur-sm" @click="closeModal" />
        <div class="relative bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md p-6">
          <h3 class="text-base font-semibold text-text-primary mb-5">
            {{ isEdit ? '编辑提醒' : '新增提醒' }}
          </h3>

          <div class="space-y-4">
            <!-- 标题 -->
            <div>
              <label class="block text-sm font-medium text-text-regular mb-1.5">提醒标题 <span class="text-danger">*</span></label>
              <input v-model="form.title" type="text" class="input-base" placeholder="例如：点外卖 / 喝水 / 站起来活动" />
            </div>

            <!-- 内容 -->
            <div>
              <label class="block text-sm font-medium text-text-regular mb-1.5">提醒内容（可选）</label>
              <input v-model="form.message" type="text" class="input-base" placeholder="例如：该点外卖啦，别忘了！" />
            </div>

            <!-- 时间 -->
            <div>
              <label class="block text-sm font-medium text-text-regular mb-1.5">提醒时间 <span class="text-danger">*</span></label>
              <input v-model="form.time" type="time" class="input-base" />
            </div>

            <!-- 重复日期 -->
            <div>
              <label class="block text-sm font-medium text-text-regular mb-2">重复</label>
              <div class="flex gap-1.5">
                <button
                  v-for="day in weekDays"
                  :key="day.value"
                  @click="toggleDay(day.value)"
                  class="flex-1 py-1.5 text-xs font-medium rounded-lg border transition-all"
                  :class="selectedDays.includes(day.value)
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white dark:bg-gray-700 dark:text-gray-300 text-text-secondary border-gray-200 dark:border-gray-600 hover:border-primary/40'"
                >
                  {{ day.label }}
                </button>
              </div>
              <div class="flex gap-2 mt-2">
                <button @click="selectPreset('workday')" class="text-xs text-primary hover:underline">工作日</button>
                <span class="text-gray-300">|</span>
                <button @click="selectPreset('everyday')" class="text-xs text-primary hover:underline">每天</button>
                <span class="text-gray-300">|</span>
                <button @click="selectPreset('weekend')" class="text-xs text-primary hover:underline">周末</button>
              </div>
            </div>
          </div>

          <div class="flex gap-3 mt-6">
            <button @click="closeModal" class="flex-1 btn-secondary text-sm">取消</button>
            <button @click="saveReminder" :disabled="saving" class="flex-1 btn-primary text-sm flex items-center justify-center gap-1.5">
              <Loader2 v-if="saving" :size="14" class="animate-spin" />
              {{ saving ? '保存中...' : (isEdit ? '保存修改' : '添加提醒') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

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
import { Plus, AlarmClock, Pencil, Trash2, Loader2, CheckCircle2, AlertCircle } from 'lucide-vue-next'
import { remindersApi } from '../api'

const reminders = ref<any[]>([])
const modalVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const toast = ref({ show: false, message: '', type: 'success' as 'success' | 'error' })
const editingId = ref<number | null>(null)

const form = ref({ title: '', message: '', time: '09:00' })
const selectedDays = ref<number[]>([1, 2, 3, 4, 5, 6, 0])

const weekDays = [
  { label: '一', value: 1 },
  { label: '二', value: 2 },
  { label: '三', value: 3 },
  { label: '四', value: 4 },
  { label: '五', value: 5 },
  { label: '六', value: 6 },
  { label: '日', value: 0 }
]

// 快捷模板
const templates = [
  { icon: '🍜', title: '点外卖', message: '该点外卖啦，别忘了！', time: '10:40' },
  { icon: '💧', title: '喝水', message: '记得补充水分，每天八杯水！', time: '16:00' },
  { icon: '🧘', title: '站起来活动', message: '久坐伤身，起来活动5分钟！', time: '15:30' },
  { icon: '☕', title: '下午茶', message: '享受一下午茶时间', time: '14:30' },
  { icon: '👀', title: '护眼提醒', message: '看远处，放松眼睛', time: '11:00' },
  { icon: '🌙', title: '下班提醒', message: '准备收工啦！', time: '18:00' }
]

function applyTemplate(tpl: typeof templates[0]) {
  form.value.title = tpl.title
  form.value.message = tpl.message
  form.value.time = tpl.time
  selectedDays.value = [1, 2, 3, 4, 5, 6, 0]
  isEdit.value = false
  editingId.value = null
  modalVisible.value = true
}

function formatDays(days: string): string {
  if (!days) return '每天'
  const d = days.split(',').map(Number)
  if (d.length === 7) return '每天'
  if (JSON.stringify(d.sort()) === JSON.stringify([1,2,3,4,5])) return '工作日'
  if (JSON.stringify(d.sort()) === JSON.stringify([0,6])) return '周末'
  const names = ['日', '一', '二', '三', '四', '五', '六']
  return d.map(v => '周' + names[v]).join('、')
}

function toggleDay(val: number) {
  const idx = selectedDays.value.indexOf(val)
  if (idx >= 0) {
    if (selectedDays.value.length > 1) selectedDays.value.splice(idx, 1)
  } else {
    selectedDays.value.push(val)
  }
}

function selectPreset(type: 'workday' | 'everyday' | 'weekend') {
  if (type === 'workday') selectedDays.value = [1, 2, 3, 4, 5]
  else if (type === 'everyday') selectedDays.value = [1, 2, 3, 4, 5, 6, 0]
  else if (type === 'weekend') selectedDays.value = [6, 0]
}

function openCreate() {
  form.value = { title: '', message: '', time: '09:00' }
  selectedDays.value = [1, 2, 3, 4, 5, 6, 0]
  isEdit.value = false
  editingId.value = null
  modalVisible.value = true
}

function openEdit(reminder: any) {
  form.value = { title: reminder.title, message: reminder.message || '', time: reminder.time }
  selectedDays.value = (reminder.days || '1,2,3,4,5,6,0').split(',').map(Number)
  isEdit.value = true
  editingId.value = reminder.id
  modalVisible.value = true
}

function closeModal() {
  modalVisible.value = false
}

async function saveReminder() {
  if (!form.value.title.trim() || !form.value.time) {
    showToast('请填写标题和时间', 'error')
    return
  }
  saving.value = true
  const daysStr = selectedDays.value.sort((a, b) => a - b).join(',')

  try {
    if (isEdit.value && editingId.value !== null) {
      await remindersApi.update(editingId.value, {
        ...form.value,
        days: daysStr,
        enabled: true
      })
      showToast('提醒已更新')
    } else {
      await remindersApi.create({ ...form.value, days: daysStr })
      showToast('提醒已添加')
    }
    modalVisible.value = false
    await loadReminders()
  } catch (e) {
    showToast('操作失败，请重试', 'error')
  } finally {
    saving.value = false
  }
}

async function toggleReminder(reminder: any) {
  await remindersApi.toggle(reminder.id)
  reminder.enabled = reminder.enabled ? 0 : 1
}

async function deleteReminder(reminder: any) {
  if (!confirm(`确定删除「${reminder.title}」提醒吗？`)) return
  await remindersApi.delete(reminder.id)
  reminders.value = reminders.value.filter(r => r.id !== reminder.id)
  showToast('提醒已删除')
}

async function loadReminders() {
  const res = await remindersApi.getAll()
  if (res.success) reminders.value = res.data || []
}

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.value = { show: true, message, type }
  setTimeout(() => { toast.value.show = false }, 2500)
}

onMounted(loadReminders)
</script>

<style scoped>
.modal-enter-active, .modal-leave-active { transition: opacity 0.2s; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.toast-enter-active, .toast-leave-active { transition: opacity 0.3s, transform 0.3s; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(12px); }
</style>

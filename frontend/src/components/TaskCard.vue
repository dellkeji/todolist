<template>
  <div
    class="group card p-4 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 animate-fade-in"
    :class="{ 'opacity-60': task.completed }"
  >
    <div class="flex items-start gap-3">
      <!-- 完成状态复选框 -->
      <button
        @click="$emit('toggle', task.id)"
        class="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full border-2 transition-all duration-200 cursor-pointer flex items-center justify-center"
        :class="task.completed
          ? 'bg-success border-success text-white'
          : 'border-gray-300 hover:border-primary'"
      >
        <Check v-if="task.completed" :size="11" />
      </button>

      <!-- 任务内容 -->
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 mb-1">
          <h4
            class="text-sm font-medium text-text-primary truncate transition-all"
            :class="{ 'line-through text-text-secondary': task.completed }"
          >
            {{ task.title }}
          </h4>
          <span
            class="flex-shrink-0 text-xs px-1.5 py-0.5 rounded-full font-medium"
            :class="task.completed ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-text-secondary'"
          >
            {{ task.completed ? '已完成' : '进行中' }}
          </span>
        </div>

        <!-- Markdown 预览（折叠展示） -->
        <div v-if="task.content" class="mt-2">
          <div
            v-if="!expanded"
            class="text-xs text-text-secondary line-clamp-2 cursor-pointer hover:text-text-regular transition-colors"
            @click="expanded = true"
          >
            {{ plainText }}
          </div>
          <div
            v-else
            class="markdown-preview text-sm cursor-pointer"
            v-html="renderedContent"
            @click="expanded = false"
          />
        </div>

        <!-- 时间信息 -->
        <div class="mt-2 flex items-center gap-3 text-xs text-text-secondary">
          <span class="flex items-center gap-1">
            <Clock :size="11" />
            创建于 {{ formatTime(task.created_at) }}
          </span>
          <span v-if="task.completed" class="flex items-center gap-1 text-green-600">
            <CheckCircle2 :size="11" />
            已完成
          </span>
        </div>
      </div>

      <!-- 操作按钮（hover 显示） -->
      <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-shrink-0">
        <button
          @click="$emit('edit', task)"
          class="w-7 h-7 rounded-lg flex items-center justify-center text-text-secondary hover:bg-blue-50 hover:text-primary transition-all cursor-pointer border-0 bg-transparent"
          title="编辑"
        >
          <Pencil :size="13" />
        </button>
        <button
          @click="$emit('delete', task.id)"
          class="w-7 h-7 rounded-lg flex items-center justify-center text-text-secondary hover:bg-red-50 hover:text-danger transition-all cursor-pointer border-0 bg-transparent"
          title="删除"
        >
          <Trash2 :size="13" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { marked } from 'marked'
import { Check, Pencil, Trash2, Clock, CheckCircle2 } from 'lucide-vue-next'
import type { Task } from '../types'

const props = defineProps<{
  task: Task
}>()

defineEmits<{
  toggle: [id: number]
  edit: [task: Task]
  delete: [id: number]
}>()

const expanded = ref(false)

const renderedContent = computed(() => marked(props.task.content || '') as string)

const plainText = computed(() => {
  return (props.task.content || '').replace(/[#*`>\-_\[\]()]/g, '').trim()
})

function formatTime(dt: string) {
  if (!dt) return ''
  return dt.slice(11, 16)
}
</script>

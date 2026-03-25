<template>
  <!-- 遮罩层 -->
  <Teleport to="body">
    <transition name="modal">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        @click.self="$emit('update:modelValue', false)"
      >
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="$emit('update:modelValue', false)" />
        <div class="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh] animate-scale-in">
          <!-- 头部 -->
          <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h3 class="text-base font-semibold text-text-primary">
              {{ isEdit ? '编辑任务' : '新建任务' }}
            </h3>
            <button
              @click="$emit('update:modelValue', false)"
              class="w-7 h-7 rounded-lg flex items-center justify-center text-text-secondary hover:bg-gray-100 hover:text-text-primary transition-all cursor-pointer border-0 bg-transparent"
            >
              <X :size="16" />
            </button>
          </div>

          <!-- 表单内容 -->
          <div class="flex-1 overflow-auto px-6 py-4 space-y-4">
            <!-- 任务标题 -->
            <div>
              <label class="block text-sm font-medium text-text-regular mb-1.5">
                任务标题 <span class="text-danger">*</span>
              </label>
              <input
                v-model="form.title"
                type="text"
                class="input-base"
                placeholder="输入任务标题..."
                @keydown.enter.prevent
              />
            </div>

            <!-- Markdown 内容 -->
            <div>
              <label class="block text-sm font-medium text-text-regular mb-1.5">
                任务详情 <span class="text-xs text-text-secondary">(支持 Markdown)</span>
              </label>
              <MarkdownEditor
                v-model="form.content"
                placeholder="用 Markdown 描述任务详情，例如：&#10;## 目标&#10;- [ ] 步骤一&#10;- [ ] 步骤二"
              />
            </div>
          </div>

          <!-- 底部操作 -->
          <div class="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
            <button class="btn-secondary" @click="$emit('update:modelValue', false)">取消</button>
            <button
              class="btn-primary"
              :disabled="!form.title.trim()"
              :class="{ 'opacity-50 cursor-not-allowed': !form.title.trim() }"
              @click="handleSubmit"
            >
              {{ isEdit ? '保存修改' : '创建任务' }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { X } from 'lucide-vue-next'
import MarkdownEditor from './MarkdownEditor.vue'
import type { Task } from '../types'

const props = defineProps<{
  modelValue: boolean
  task?: Task | null
  date: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: { title: string; content: string; date: string }]
}>()

const isEdit = ref(false)
const form = ref({ title: '', content: '' })

watch(() => props.modelValue, (val) => {
  if (val) {
    isEdit.value = !!props.task
    form.value = {
      title: props.task?.title || '',
      content: props.task?.content || ''
    }
  }
})

function handleSubmit() {
  if (!form.value.title.trim()) return
  emit('submit', {
    title: form.value.title.trim(),
    content: form.value.content,
    date: props.date
  })
}
</script>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>

<template>
  <div class="markdown-editor h-full flex flex-col">
    <div class="flex items-center gap-2 mb-2">
      <button
        @click="mode = 'edit'"
        class="tab-btn"
        :class="{ 'tab-btn-active': mode === 'edit' }"
      >
        <Pencil :size="13" />
        编辑
      </button>
      <button
        @click="mode = 'preview'"
        class="tab-btn"
        :class="{ 'tab-btn-active': mode === 'preview' }"
      >
        <Eye :size="13" />
        预览
      </button>
      <button
        @click="mode = 'split'"
        class="tab-btn"
        :class="{ 'tab-btn-active': mode === 'split' }"
      >
        <Columns2 :size="13" />
        分屏
      </button>
    </div>

    <div class="flex-1 flex gap-3 min-h-0">
      <!-- 编辑区 -->
      <div
        v-show="mode === 'edit' || mode === 'split'"
        class="flex-1 flex flex-col min-w-0"
      >
        <textarea
          v-model="localValue"
          @input="onInput"
          class="flex-1 w-full input-base resize-none font-mono text-sm leading-relaxed min-h-[200px]"
          :placeholder="placeholder"
        />
      </div>

      <!-- 预览区 -->
      <div
        v-show="mode === 'preview' || mode === 'split'"
        class="flex-1 overflow-auto border border-gray-200 rounded-lg p-3 bg-gray-50 min-h-[200px]"
      >
        <div
          v-if="localValue"
          class="markdown-preview"
          v-html="renderedHtml"
        />
        <p v-else class="text-text-secondary text-sm italic">暂无内容预览</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { marked } from 'marked'
import { Pencil, Eye, Columns2 } from 'lucide-vue-next'

const props = defineProps<{
  modelValue: string
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const mode = ref<'edit' | 'preview' | 'split'>('split')
const localValue = ref(props.modelValue)

watch(() => props.modelValue, (val) => {
  localValue.value = val
})

const renderedHtml = computed(() => {
  return marked(localValue.value || '') as string
})

function onInput() {
  emit('update:modelValue', localValue.value)
}
</script>

<style scoped>
.tab-btn {
  @apply flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium text-text-secondary transition-all duration-200 hover:bg-gray-100 hover:text-text-primary cursor-pointer border-0 bg-transparent;
}
.tab-btn-active {
  @apply bg-blue-50 text-primary;
}
</style>

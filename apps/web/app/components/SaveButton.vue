<script setup lang="ts">
import type { InteractionKind, InteractionMode } from '../utils/interactionStore'

const props = defineProps<{
  mode: InteractionMode
  kind: InteractionKind
  id: string
  label: string
  href: string
  /** icon = compact star for cards; text = labeled button for detail pages */
  variant?: 'icon' | 'text'
}>()

const { isSaved, toggle, loaded, storageOk } = useInteractions()
const saved = computed(() => loaded.value && isSaved(props.mode, props.kind, props.id))
const verb = computed(() => (props.mode === 'favorite' ? '收藏' : '关注'))
const text = computed(() => (saved.value ? `已${verb.value}` : verb.value))
const title = computed(() =>
  storageOk.value
    ? `${verb.value}只保存在本机浏览器，不登录、不同步`
    : '本机存储不可用，无法保存'
)

function onClick(event: MouseEvent) {
  event.preventDefault()
  event.stopPropagation()
  toggle({ mode: props.mode, kind: props.kind, id: props.id, label: props.label, href: props.href })
}
</script>

<template>
  <button
    type="button"
    class="save-btn"
    :class="[variant === 'text' ? 'as-text' : 'as-icon', { on: saved }]"
    :aria-pressed="saved"
    :aria-label="`${text}：${label}`"
    :title="title"
    :disabled="!storageOk"
    @click="onClick"
  >
    <svg v-if="mode === 'favorite'" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4 6.9 19.3 8 13.6l-4.3-4 5.8-.7z"
        :fill="saved ? 'currentColor' : 'none'"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
    </svg>
    <svg v-else viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.600-7 10-7 10z"
        :fill="saved ? 'currentColor' : 'none'"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
    </svg>
    <span v-if="variant === 'text'">{{ text }}</span>
  </button>
</template>

<style scoped>
.save-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border: 1px solid var(--line-strong);
  background: var(--bg-elevated);
  color: var(--ink-soft);
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

.save-btn:hover:not(:disabled) {
  border-color: var(--teal);
  color: var(--teal-deep);
}

.save-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.save-btn.on {
  border-color: var(--teal);
  background: var(--teal-soft);
  color: var(--teal-deep);
}

.as-icon {
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
}

.as-text {
  min-height: 2.5rem;
  padding: 0.45rem 1rem;
  border-radius: 999px;
  font-size: 0.9rem;
  font-weight: 600;
}
</style>

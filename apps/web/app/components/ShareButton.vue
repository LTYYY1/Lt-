<script setup lang="ts">
const props = defineProps<{
  title: string
  /** Site-relative path, e.g. /wuchan/cn-yantai-apple */
  href: string
}>()

const message = ref('')
let timer: ReturnType<typeof setTimeout> | null = null

function say(text: string) {
  message.value = text
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => (message.value = ''), 2600)
}

async function copy(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    say('链接已复制')
  } catch {
    const el = document.createElement('textarea')
    el.value = url
    el.setAttribute('readonly', '')
    el.style.position = 'fixed'
    el.style.opacity = '0'
    document.body.appendChild(el)
    el.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(el)
    say(ok ? '链接已复制' : '复制失败，请手动复制地址栏')
  }
}

async function share() {
  const url = new URL(props.href, window.location.origin).toString()
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: props.title, url })
      return
    } catch (err: any) {
      if (err?.name === 'AbortError') return
    }
  }
  await copy(url)
}

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <span class="share">
    <button type="button" class="share-btn" :aria-label="`分享：${title}`" @click.prevent.stop="share">
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path
          d="M12 4v11M7.5 8.5L12 4l4.500 4.500M5 13v5.500a1.500 1.500 0 0 0 1.500 1.500h11a1.500 1.500 0 0 0 1.500-1.500V13"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>分享</span>
    </button>
    <span class="sr-live" role="status" aria-live="polite">{{ message }}</span>
    <span v-if="message" class="toast" aria-hidden="true">{{ message }}</span>
  </span>
</template>

<style scoped>
.share {
  position: relative;
  display: inline-flex;
}

.share-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.5rem;
  padding: 0.45rem 1rem;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  background: var(--bg-elevated);
  color: var(--ink-soft);
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
}

.share-btn:hover {
  border-color: var(--teal);
  color: var(--teal-deep);
}

.toast {
  position: absolute;
  top: calc(100% + 0.4rem);
  left: 0;
  padding: 0.3rem 0.65rem;
  border-radius: 8px;
  background: var(--ink);
  color: #fff;
  font-size: 0.8rem;
  white-space: nowrap;
  z-index: 5;
}
</style>

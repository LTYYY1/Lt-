<script setup lang="ts">
import type { InteractionKind } from '../utils/interactionStore'

const { items, loaded, storageOk, toggle, ensureLoaded } = useInteractions()
onMounted(ensureLoaded)

const KIND_LABELS: Record<InteractionKind, string> = {
  product: '物产',
  origin: '产地',
  producer: '生产者',
  topic: '专题',
  province: '省份'
}

const groups = computed(() => {
  const order: InteractionKind[] = ['product', 'origin', 'producer', 'topic', 'province']
  return order
    .map((kind) => ({ kind, label: KIND_LABELS[kind], list: items.value.filter((i) => i.kind === kind) }))
    .filter((g) => g.list.length)
})

function remove(i: (typeof items.value)[number]) {
  toggle({ mode: i.mode, kind: i.kind, id: i.id, label: i.label, href: i.href })
}

useHead({ title: '我的收藏与关注 · 中国物产' })
</script>

<template>
  <div class="container page">
    <p class="eyebrow">我的</p>
    <h1>收藏与关注</h1>
    <p class="soft lead">
      收藏的物产、产地、生产者，以及关注的省份和专题，都只保存在这台设备的浏览器里。
      这里没有账号，也不会同步到其他设备；清除浏览器数据会一并清除它们。
    </p>

    <p v-if="!storageOk" class="warn" role="alert">当前浏览器禁用了本地存储，收藏与关注无法保存。</p>

    <template v-if="loaded && groups.length">
      <section v-for="g in groups" :key="g.kind" class="group">
        <h2>{{ g.label }}</h2>
        <ul class="list">
          <li v-for="i in g.list" :key="`${i.mode}:${i.id}`" class="row card">
            <NuxtLink :to="i.href" class="name">{{ i.label }}</NuxtLink>
            <span class="tag">{{ i.mode === 'favorite' ? '收藏' : '关注' }}</span>
            <button type="button" class="rm" @click="remove(i)">移除</button>
          </li>
        </ul>
      </section>
    </template>
    <p v-else-if="loaded" class="empty-block muted">
      还没有收藏或关注。在物产卡片右上角点星标，或在省份、专题页点「关注」，它们就会出现在这里。
      <NuxtLink to="/wuchan">去发现物产</NuxtLink>
    </p>
    <p v-else class="muted">正在读取本机记录…</p>

  </div>
</template>

<style scoped>
h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.55rem;
}

.lead {
  max-width: 42rem;
  margin: 0 0 2rem;
}

.group {
  margin-top: 2rem;
}

.group h2 {
  font-size: 1.25rem;
  margin-bottom: 0.8rem;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.6rem;
}

.row {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.75rem 1.1rem;
}

.name {
  font-family: var(--font-serif);
  font-weight: 600;
}

.name:hover {
  color: var(--teal-deep);
  text-decoration: underline;
}

.rm {
  margin-left: auto;
  border: 0;
  background: none;
  color: var(--ink-muted);
  cursor: pointer;
  font: inherit;
  font-size: 0.85rem;
}

.rm:hover {
  color: var(--season);
}

.warn {
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  background: var(--season-bg);
  color: var(--season);
}

.empty-block {
  padding: 1.25rem;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
}

.empty-block a {
  color: var(--teal-deep);
  text-decoration: underline;
}

</style>

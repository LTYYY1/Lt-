<script setup lang="ts">
import seed from '../data/production-records-seed.json'
import {
  PRODUCTION_STAGE_LABELS,
  type ProductionRecord
} from '../types/producerExtension'

const props = defineProps<{ productId: string; producerIds?: string[]; hideWhenEmpty?: boolean }>()

const records = computed(() =>
  ((seed.records || []) as ProductionRecord[]).filter(
    (r) =>
      r.reviewStatus === 'approved' &&
      (r.productId === props.productId || (r.producerId && props.producerIds?.includes(r.producerId)))
  )
)
</script>

<template>
  <section v-if="records.length || !hideWhenEmpty" class="panel card" id="process">
    <h2>生产过程</h2>
    <ol v-if="records.length" class="timeline">
      <li v-for="r in records" :key="r.recordId">
        <time :datetime="r.occurredAt">{{ r.occurredAt.slice(0, 10) }}</time>
        <strong>{{ PRODUCTION_STAGE_LABELS[r.stage] }}</strong>
        <p v-if="r.note">{{ r.note }}</p>
      </li>
    </ol>
    <div v-else class="empty" role="status">
      <strong>暂无生产过程记录</strong>
      <span>
        播种、管理、采收这些环节的照片和视频，只会来自真实生产者用手机端提交并通过审核的内容。目前还没有，我们不会用图片或文字补位。
      </span>
    </div>
  </section>
</template>

<style scoped>
.panel {
  padding: 1.15rem 1.2rem 1.25rem;
  margin-bottom: 1rem;
}

.panel h2 {
  margin-bottom: 0.7rem;
  font-size: 1.05rem;
}

.empty {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.8rem 0.9rem;
  border-radius: 12px;
  border: 1px dashed var(--line-strong);
  font-size: 0.92rem;
  color: var(--ink-soft);
}

.timeline {
  margin: 0;
  padding-left: 1.1rem;
  display: grid;
  gap: 0.8rem;
}

.timeline time {
  display: block;
  font-size: 0.78rem;
  color: var(--ink-muted);
}

.timeline p {
  margin: 0.2rem 0 0;
}
</style>

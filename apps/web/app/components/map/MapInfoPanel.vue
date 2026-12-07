<script setup lang="ts">
import type { MapCategoryId, MapSelection } from '../../services/map/MapDataService'

const props = defineProps<{
  selection: MapSelection | null
  hoveredName: string
  categoryId: MapCategoryId
  modeLabel: string
  catalogMatchCount: number | null
  viewLevel: string
}>()

const emit = defineEmits<{
  enterPilot: []
  openCity: [slug: string]
  drill: []
  clear: []
  goCountry: []
}>()

const title = computed(() => props.selection?.name || '中国物产 GIS 总览')

const levelHint = computed(() => {
  if (props.viewLevel === 'country') return '点击省域下钻到市级'
  if (props.viewLevel === 'province') return '点击市域下钻到区县'
  if (props.viewLevel === 'city') return '点击区县查看详情（叶子节点）'
  return ''
})
</script>

<template>
  <aside class="panel card" aria-live="polite">
    <p class="eyebrow">{{ modeLabel }} · {{ levelHint || '行政区探索' }}</p>
    <h3>{{ title }}</h3>

    <p v-if="hoveredName && hoveredName !== selection?.name" class="hover muted">
      悬停：{{ hoveredName }}
    </p>

    <template v-if="!selection">
      <p class="soft">
        在地图上悬停或点击行政区开始探索。可省→市→区县下钻；面包屑可返回。搜索与品类筛选仅作用于辽宁试点目录草稿。
      </p>
      <p class="note muted">底图与行政区划边界由高德地图服务提供；请遵守其服务条款与审图要求。</p>
      <button type="button" class="btn btn-teal" @click="emit('enterPilot')">进入辽宁试点</button>
    </template>

    <template v-else-if="selection.coverage === 'pilot'">
      <p class="tag-row">
        <span class="tag tag-pilot">试点已覆盖</span>
        <span class="tag">{{ selection.level }}</span>
        <span v-if="categoryId !== 'all'" class="tag">筛选：{{ categoryId }}</span>
      </p>
      <p class="soft">
        <template v-if="selection.level === 'province'">
          辽宁为当前唯一区域试点。可继续下钻到市 / 区县，或打开既有物产发现页。
        </template>
        <template v-else-if="selection.level === 'city'">
          市级视图（DEMO）。区县可继续点选；匹配到目录城市时可进入产区页。
        </template>
        <template v-else>
          区县叶子节点。不展示虚构产量或全国统计。
        </template>
      </p>
      <p v-if="catalogMatchCount != null" class="count soft">
        当前筛选下试点目录匹配约 <strong>{{ catalogMatchCount }}</strong> 条（DEMO 草稿，非正式统计）。
      </p>
      <div class="actions">
        <button
          v-if="selection.level === 'province' || selection.level === 'country'"
          type="button"
          class="btn btn-teal"
          @click="emit('drill')"
        >
          下钻市级
        </button>
        <button
          v-if="selection.citySlug"
          type="button"
          class="btn btn-teal"
          @click="emit('openCity', selection.citySlug)"
        >
          打开 {{ selection.shortName }} 产区页
        </button>
        <button type="button" class="btn btn-teal" @click="emit('enterPilot')">进入辽宁发现</button>
        <NuxtLink class="btn btn-outline" to="/wuchan">浏览物产库</NuxtLink>
      </div>
    </template>

    <template v-else>
      <p class="tag-row">
        <span class="tag">试点未覆盖</span>
        <span class="tag">{{ selection.level }}</span>
      </p>
      <p class="soft empty">
        该行政区暂未纳入首期试点内容。仍可继续下钻查看高德行政区划骨架，但不填充虚构物产钉点或正式统计数字。
      </p>
      <p class="note muted">可先从辽宁试点了解物产 → 产区 → 生产者路径。</p>
      <div class="actions">
        <button
          v-if="selection.level === 'province'"
          type="button"
          class="btn btn-outline"
          @click="emit('drill')"
        >
          继续下钻市级
        </button>
        <button type="button" class="btn btn-outline" @click="emit('enterPilot')">查看辽宁试点</button>
        <button type="button" class="btn btn-outline" @click="emit('goCountry')">回全国</button>
      </div>
    </template>
  </aside>
</template>

<style scoped>
.panel {
  padding: 1.25rem 1.3rem 1.35rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  min-height: 100%;
}

h3 {
  font-size: 1.3rem;
}

.soft,
.note,
.hover,
.count {
  margin: 0;
  line-height: 1.65;
  font-size: 0.94rem;
}

.note {
  font-size: 0.82rem;
}

.empty {
  padding: 0.8rem 0.9rem;
  border-radius: 12px;
  background: var(--teal-soft);
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
}

.tag-pilot {
  background: var(--teal-soft);
  color: var(--teal-deep);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.35rem;
}
</style>

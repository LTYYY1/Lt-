<script setup lang="ts">
import { PROVINCES, type ProvinceEntry } from '../utils/provinces'

const selected = ref<ProvinceEntry | null>(null)

const emit = defineEmits<{
  enterPilot: []
}>()

function selectProvince(province: ProvinceEntry) {
  selected.value = province
}

function enterLiaoning() {
  selected.value = PROVINCES.find((p) => p.id === 'liaoning') || null
  emit('enterPilot')
}

function onKeySelect(province: ProvinceEntry, event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    selectProvince(province)
  }
}
</script>

<template>
  <div class="map-module">
    <div class="map-frame" role="group" aria-labelledby="china-map-caption">
      <p id="china-map-caption" class="visually-hidden">
        中国省级行政区示意总览图，非官方边界。使用下方省域按钮选择探索。
      </p>
      <svg
        class="schematic"
        viewBox="0 0 800 560"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <!-- Intentionally stylized landmass — editorial illustration, not GIS boundaries -->
        <defs>
          <linearGradient id="landWash" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e8efeb" />
            <stop offset="100%" stop-color="#d7e2dd" />
          </linearGradient>
          <filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#1c2422" flood-opacity="0.06" />
          </filter>
        </defs>

        <rect width="800" height="560" fill="#f7f9f8" rx="18" />

        <!-- Outer silhouette (schematic) -->
        <path
          filter="url(#soft)"
          fill="url(#landWash)"
          stroke="#c5d4ce"
          stroke-width="1.5"
          d="M118 168
            C96 148 78 128 92 98
            C118 62 168 72 208 86
            C248 54 318 48 372 78
            C410 48 468 42 510 68
            C548 38 602 48 638 78
            C678 54 722 78 738 118
            C762 158 748 198 722 228
            C748 258 742 302 712 328
            C738 362 728 408 688 432
            C702 468 668 498 628 508
            C598 528 548 538 508 522
            C468 548 408 542 368 512
            C328 538 268 528 238 492
            C188 508 138 478 128 432
            C88 408 72 348 92 308
            C68 268 78 208 118 168 Z"
        />

        <!-- Interior province tiles: abstract blocks, not official polygons -->
        <g class="tiles" fill="#f2f6f4" stroke="#b9c9c3" stroke-width="1">
          <rect x="70" y="110" width="130" height="110" rx="10" data-id="xinjiang" />
          <rect x="210" y="130" width="90" height="70" rx="10" data-id="gansu" />
          <rect x="210" y="210" width="88" height="70" rx="10" data-id="qinghai" />
          <rect x="150" y="280" width="110" height="90" rx="10" data-id="xizang" />
          <rect x="270" y="280" width="100" height="95" rx="10" data-id="sichuan" />
          <rect x="270" y="385" width="88" height="78" rx="10" data-id="yunnan" />
          <rect x="368" y="385" width="78" height="70" rx="10" data-id="guizhou" />
          <rect x="380" y="300" width="55" height="55" rx="8" data-id="chongqing" />
          <rect x="310" y="175" width="55" height="55" rx="8" data-id="ningxia" />
          <rect x="320" y="100" width="150" height="70" rx="10" data-id="neimenggu" />
          <rect x="375" y="180" width="55" height="85" rx="8" data-id="shaanxi" />
          <rect x="440" y="185" width="48" height="70" rx="8" data-id="shanxi" />
          <rect x="440" y="265" width="70" height="55" rx="8" data-id="henan" />
          <rect x="440" y="330" width="70" height="55" rx="8" data-id="hubei" />
          <rect x="440" y="395" width="70" height="55" rx="8" data-id="hunan" />
          <rect x="385" y="430" width="70" height="55" rx="8" data-id="guangxi" />
          <rect x="465" y="455" width="78" height="48" rx="8" data-id="guangdong" />
          <rect x="490" y="515" width="42" height="28" rx="8" data-id="hainan" />
          <rect x="500" y="185" width="55" height="70" rx="8" data-id="hebei" />
          <rect x="520" y="160" width="28" height="22" rx="6" data-id="beijing" />
          <rect x="550" y="175" width="26" height="20" rx="6" data-id="tianjin" />
          <rect x="565" y="210" width="70" height="55" rx="8" data-id="shandong" />
          <rect x="520" y="270" width="55" height="55" rx="8" data-id="anhui" />
          <rect x="585" y="270" width="55" height="48" rx="8" data-id="jiangsu" />
          <rect x="645" y="285" width="28" height="22" rx="6" data-id="shanghai" />
          <rect x="585" y="328" width="55" height="48" rx="8" data-id="zhejiang" />
          <rect x="520" y="335" width="55" height="55" rx="8" data-id="jiangxi" />
          <rect x="575" y="385" width="55" height="55" rx="8" data-id="fujian" />
          <rect
            class="tile-liaoning"
            x="575"
            y="125"
            width="72"
            height="58"
            rx="10"
            data-id="liaoning"
          />
          <rect x="600" y="78" width="70" height="42" rx="8" data-id="jilin" />
          <rect x="615" y="28" width="90" height="48" rx="8" data-id="heilongjiang" />
        </g>
      </svg>

      <button
        v-for="province in PROVINCES"
        :key="province.id"
        type="button"
        class="hotspot"
        :class="{
          pilot: province.status === 'pilot',
          active: selected?.id === province.id
        }"
        :style="{ left: `${province.x}%`, top: `${province.y}%` }"
        :aria-pressed="selected?.id === province.id"
        :aria-label="`${province.name}${province.status === 'pilot' ? '，试点已覆盖' : '，试点未覆盖'}`"
        @click="selectProvince(province)"
        @keydown="onKeySelect(province, $event)"
      >
        <span class="dot" aria-hidden="true" />
        <span class="label">{{ province.shortName }}</span>
      </button>
    </div>

    <aside class="map-panel card" aria-live="polite">
      <template v-if="!selected">
        <p class="eyebrow">中国物产信息大全</p>
        <h3>省级示意入口</h3>
        <p class="soft">
          点击省域进入探索。当前仅辽宁省试点已覆盖；其余省域显示诚实空态，不虚构全国物产钉点。
        </p>
        <p class="note muted">本图为编辑示意插画，非官方行政区划边界，亦不作测绘用途。</p>
        <button type="button" class="btn btn-teal" @click="enterLiaoning">进入辽宁试点</button>
      </template>

      <template v-else-if="selected.status === 'pilot'">
        <p class="eyebrow">试点已覆盖</p>
        <h3>{{ selected.name }}</h3>
        <p class="soft">
          辽宁为当前唯一区域试点：约 59 种物产目录草稿、十四城产区入口与样例生产者页可继续探索。
        </p>
        <div class="panel-actions">
          <NuxtLink class="btn btn-teal" to="#liaoning-pilot" @click="emit('enterPilot')">
            进入辽宁发现
          </NuxtLink>
          <NuxtLink class="btn btn-outline" to="/wuchan">浏览物产库</NuxtLink>
        </div>
      </template>

      <template v-else>
        <p class="eyebrow">试点未覆盖</p>
        <h3>{{ selected.name }}</h3>
        <p class="soft empty-copy">
          该省域暂未纳入首期试点内容。全国骨架将按来源逐步扩充；此处不作虚假繁荣填充。
        </p>
        <p class="note muted">可先从辽宁试点了解物产 → 产区 → 生产者路径。</p>
        <button type="button" class="btn btn-outline" @click="enterLiaoning">查看辽宁试点</button>
      </template>
    </aside>
  </div>
</template>

<style scoped>
.map-module {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(240px, 0.85fr);
  gap: 1.25rem;
  align-items: stretch;
}

.map-frame {
  position: relative;
  border: 1px solid var(--line);
  border-radius: 18px;
  background:
    radial-gradient(120% 80% at 70% 20%, rgba(47, 111, 106, 0.06), transparent 55%),
    var(--bg-elevated);
  overflow: hidden;
  min-height: 320px;
}

.schematic {
  display: block;
  width: 100%;
  height: auto;
}

.tile-liaoning {
  fill: #d7ebe6 !important;
  stroke: #2f6f6a !important;
  stroke-width: 2;
}

.hotspot {
  position: absolute;
  transform: translate(-50%, -50%);
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  padding: 0.18rem 0.45rem 0.18rem 0.28rem;
  border: 1px solid transparent;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
  color: var(--ink-soft);
  font-size: 0.72rem;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.hotspot:hover,
.hotspot:focus-visible {
  background: #fff;
  border-color: #b8cdc7;
  outline: none;
}

.hotspot.active {
  border-color: var(--teal);
  color: var(--teal-deep);
  background: #fff;
}

.hotspot.pilot {
  background: rgba(47, 111, 106, 0.12);
  border-color: rgba(47, 111, 106, 0.35);
  color: var(--teal-deep);
  font-weight: 600;
  font-size: 0.78rem;
  padding: 0.28rem 0.55rem 0.28rem 0.35rem;
}

.hotspot.pilot .dot {
  background: var(--teal);
  box-shadow: 0 0 0 3px rgba(47, 111, 106, 0.18);
}

.dot {
  width: 0.42rem;
  height: 0.42rem;
  border-radius: 50%;
  background: #9aaba5;
  flex-shrink: 0;
}

.map-panel {
  padding: 1.35rem 1.35rem 1.4rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  justify-content: center;
}

.map-panel h3 {
  font-size: 1.35rem;
}

.map-panel .soft {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.7;
}

.note {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.55;
}

.empty-copy {
  padding: 0.85rem 0.95rem;
  border-radius: 12px;
  background: var(--teal-soft);
}

.panel-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  margin-top: 0.35rem;
}

.map-panel .btn {
  align-self: flex-start;
  margin-top: 0.25rem;
}

@media (max-width: 900px) {
  .map-module {
    grid-template-columns: 1fr;
  }

  .hotspot:not(.pilot) .label {
    display: none;
  }

  .hotspot:not(.pilot) {
    padding: 0.2rem;
  }
}
</style>

<script setup lang="ts">
type Row = { adcode: string; shortName: string; name: string; count: number; kind: 'pilot' | 'sample' | 'empty' }
const props = defineProps<{ rows: Row[] }>()

/** Schematic tile positions (column,row). Not geography: no boundaries, no true distances. */
const TILES: Record<string, [number, number]> = {
  '230000': [8, 0],
  '220000': [8, 1],
  '150000': [5, 1],
  '650000': [1, 1],
  '620000': [3, 2],
  '640000': [4, 2],
  '140000': [5, 2],
  '110000': [6, 2],
  '210000': [8, 2],
  '630000': [2, 2],
  '540000': [1, 3],
  '510000': [3, 3],
  '610000': [4, 3],
  '410000': [5, 3],
  '130000': [6, 3],
  '120000': [7, 3],
  '500000': [3, 4],
  '420000': [4, 4],
  '340000': [5, 4],
  '370000': [6, 4],
  '320000': [7, 4],
  '310000': [8, 4],
  '530000': [2, 5],
  '520000': [3, 5],
  '430000': [4, 5],
  '360000': [5, 5],
  '330000': [6, 5],
  '350000': [7, 5],
  '450000': [3, 6],
  '440000': [4, 6],
  '460000': [4, 7]
}

const COLS = 9
const ROWS = 8

const placed = computed(() =>
  props.rows
    .filter((r) => TILES[r.adcode])
    .map((r) => ({ ...r, x: TILES[r.adcode]![0], y: TILES[r.adcode]![1] }))
)

function level(count: number) {
  if (count >= 5) return 3
  if (count >= 3) return 2
  if (count >= 1) return 1
  return 0
}
</script>

<template>
  <div class="atlas-wrap">
    <ul class="atlas" :style="{ '--cols': COLS, '--rows': ROWS }" aria-label="全国省级示意图">
      <li
        v-for="p in placed"
        :key="p.adcode"
        class="tile-cell"
        :style="{ gridColumn: p.x + 1, gridRow: p.y + 1 }"
      >
        <NuxtLink
          :to="`/shengfen/${p.adcode}`"
          class="tile"
          :class="[`k-${p.kind}`, `lv-${level(p.count)}`]"
          :aria-label="`${p.name}：${p.count ? `${p.count} 种物产样例` : '暂无物产样例'}`"
        >
          <span class="name">{{ p.shortName }}</span>
          <span class="num">{{ p.count ? p.count : '·' }}</span>
        </NuxtLink>
      </li>
    </ul>
    <div class="legend">
      <span><i class="sw k-pilot" />资料较完整</span>
      <span><i class="sw lv-2 k-sample" />已有收录</span>
      <span><i class="sw lv-0 k-empty" />暂无样例</span>
      <span class="note">方块仅为省份示意位置，不代表真实边界与距离；数字为目前收录的物产样例数。</span>
    </div>
  </div>
</template>

<style scoped>
.atlas {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  grid-template-rows: repeat(var(--rows), auto);
  gap: 0.4rem;
  max-width: 44rem;
  margin-inline: auto;
}

.tile-cell {
  display: flex;
}

.tile {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.05rem;
  min-height: 3.2rem;
  padding: 0.3rem 0.1rem;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--bg-elevated);
  color: var(--ink);
  transition: transform 0.15s ease, border-color 0.15s ease;
}

.tile:hover {
  transform: translateY(-2px);
  border-color: var(--teal);
}

.name {
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.num {
  font-size: 0.72rem;
  color: var(--ink-muted);
}

.k-sample.lv-1,
.sw.k-sample.lv-1 {
  background: #e7f6ea;
}

.k-sample.lv-2 {
  background: #cfe8d4;
}

.k-sample.lv-3 {
  background: #b7dcb8;
}

.k-empty {
  background: transparent;
  border-style: dashed;
  color: var(--ink-muted);
}

.k-pilot {
  background: var(--teal);
  border-color: var(--teal-deep);
  color: #fff;
}

.k-pilot .num {
  color: rgba(255, 255, 255, 0.85);
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.2rem;
  align-items: center;
  margin-top: 1rem;
  font-size: 0.82rem;
  color: var(--ink-soft);
  justify-content: center;
}

.sw {
  display: inline-block;
  width: 0.9rem;
  height: 0.9rem;
  margin-right: 0.35rem;
  border-radius: 4px;
  border: 1px solid var(--line-strong);
  vertical-align: -0.1rem;
}

.note {
  flex-basis: 100%;
  text-align: center;
  color: var(--ink-muted);
  font-size: 0.78rem;
}

@media (max-width: 560px) {
  .atlas {
    gap: 0.25rem;
  }

  .tile {
    min-height: 2.9rem;
  }

  .name {
    font-size: 0.74rem;
  }
}
</style>

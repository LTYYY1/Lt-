<script setup lang="ts">
import { LIAONING_ADCODE } from '../services/map/MapDataService'

const { byMonth, currentMonth } = useCatalog()
const months = Array.from({ length: 12 }, (_, i) => i + 1)

function preview(month: number) {
  const list = byMonth(month)
  return {
    total: list.length,
    items: list.slice(0, 6)
  }
}
</script>

<template>
  <div class="page">
    <div class="container">
      <p class="eyebrow">按时间发现</p>
      <h1>物产日历</h1>
      <p class="soft lead">
        这是辽宁试点留下的物产日历，按公历月份列出试点目录里的产季参考。它不是全国二十四节气。节气页在
        <NuxtLink to="/jieqi">节气时令</NuxtLink>
        。当前中国标准时间是 {{ currentMonth }} 月。格子里的名字多数仍是目录草稿，不能当成当月有货。
      </p>

      <div class="calendar">
        <article
          v-for="month in months"
          :key="month"
          class="month card"
          :class="{ current: month === currentMonth }"
        >
          <header>
            <h2>{{ month }}月<span v-if="month === currentMonth"> · 本月</span></h2>
            <span class="muted">{{ preview(month).total }} 条</span>
          </header>
          <ul>
            <li v-for="item in preview(month).items" :key="item.id">
              <NuxtLink :to="`/wuchan/${item.id}`">{{ item.name }}</NuxtLink>
            </li>
          </ul>
          <p v-if="preview(month).total > 6" class="more">
            <NuxtLink :to="`/wuchan?month=${month}&province=${LIAONING_ADCODE}`">
              看辽宁这月全部 {{ preview(month).total }} 条
            </NuxtLink>
          </p>
          <p v-else-if="preview(month).total === 0" class="more muted">本月暂无季节数组条目</p>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page {
  padding-bottom: 3rem;
  background:
    radial-gradient(circle at top left, rgba(47, 111, 106, 0.08), transparent 34%),
    linear-gradient(180deg, #eef5f2 0%, var(--bg) 28%);
}

h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.55rem;
}

.lead {
  max-width: 44rem;
  margin: 0 0 1.6rem;
}

.calendar {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.9rem;
}

.month {
  padding: 1rem 1rem 1.05rem;
  min-height: 220px;
}

.month.current {
  border-color: var(--teal);
  box-shadow: 0 0 0 1px var(--teal), var(--shadow);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
  margin-bottom: 0.7rem;
}

h2 {
  font-size: 1.05rem;
}

ul {
  margin: 0;
  padding-left: 1.05rem;
  display: grid;
  gap: 0.28rem;
}

li a {
  color: var(--ink-soft);
}

li a:hover {
  color: var(--teal-deep);
}

.more {
  margin: 0.65rem 0 0;
  font-size: 0.86rem;
}

@media (max-width: 960px) {
  .calendar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .calendar {
    grid-template-columns: 1fr;
  }
}
</style>

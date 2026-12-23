<script setup lang="ts">
import type { SolarTermInstance } from '../utils/solarTerms'

const props = defineProps<{
  terms: SolarTermInstance[]
  currentName: string
  /** Date (YYYY-MM-DD) of the current term instance; used with the name so a same-named term of another year is never highlighted. */
  currentDate?: string
  nextName: string
  daysToNext: number
  /** When set, dots become links to /jieqi?term=… */
  linked?: boolean
  size?: 'hero' | 'compact'
}>()

const CX = 220
const CY = 220
const R = 150
const LABEL_R = 188

const SEASON_COLOR: Record<string, string> = {
  春: '#5ea34a',
  夏: '#2f7a45',
  秋: '#c47a3a',
  冬: '#6f93a8'
}

function isCurrent(t: SolarTermInstance) {
  return t.name === props.currentName && (!props.currentDate || t.date === props.currentDate)
}

const ordered = computed(() => {
  const spring = props.terms.findIndex((t) => t.name === '立春')
  const rotated = [...props.terms.slice(spring), ...props.terms.slice(0, spring)]
  return rotated.map((t, i) => {
    const angle = ((i * 15 - 90) * Math.PI) / 180
    const at = (r: number, fn: (a: number) => number, c: number) => Math.round((c + r * fn(angle)) * 100) / 100
    return {
      ...t,
      x: at(R, Math.cos, CX),
      y: at(R, Math.sin, CY),
      lx: at(LABEL_R, Math.cos, CX),
      ly: at(LABEL_R, Math.sin, CY),
      current: isCurrent(t),
      color: SEASON_COLOR[t.season]
    }
  })
})

const current = computed(() => props.terms.find(isCurrent))
</script>

<template>
  <figure class="ring" :class="size === 'compact' ? 'compact' : 'hero'">
    <svg viewBox="0 0 440 440" role="img" :aria-label="`二十四节气轮，当前节气：${currentName}`">
      <circle :cx="CX" :cy="CY" :r="R" fill="none" stroke="#c5dce8" stroke-width="1" />
      <circle :cx="CX" :cy="CY" :r="R - 34" fill="#ffffff" stroke="#c5dce8" stroke-width="1" />
      <g v-for="t in ordered" :key="t.name">
        <NuxtLink v-if="linked" :to="`/jieqi?term=${encodeURIComponent(t.name)}`" custom v-slot="{ href, navigate }">
          <a :href="href" :aria-label="`${t.name} ${t.year}年${t.month}月${t.day}日`" @click="navigate">
            <line :x1="t.x" :y1="t.y" :x2="t.lx" :y2="t.ly" class="hit" />
            <circle :cx="t.x" :cy="t.y" :r="t.current ? 11 : 6" :fill="t.current ? '#c47a3a' : t.color" />
            <text :x="t.lx" :y="t.ly" text-anchor="middle" dominant-baseline="middle" class="lab" :class="{ cur: t.current }">
              {{ t.name }}
            </text>
          </a>
        </NuxtLink>
        <g v-else>
          <circle :cx="t.x" :cy="t.y" :r="t.current ? 11 : 6" :fill="t.current ? '#c47a3a' : t.color" />
          <text :x="t.lx" :y="t.ly" text-anchor="middle" dominant-baseline="middle" class="lab" :class="{ cur: t.current }">
            {{ t.name }}
          </text>
        </g>
      </g>
      <text :x="CX" :y="CY - 34" text-anchor="middle" class="c-kicker">当前节气</text>
      <text :x="CX" :y="CY + 12" text-anchor="middle" class="c-name">{{ currentName }}</text>
      <text v-if="current" :x="CX" :y="CY + 38" text-anchor="middle" class="c-date">
        {{ current.year }}年{{ current.month }}月{{ current.day }}日起
      </text>
      <text :x="CX" :y="CY + 60" text-anchor="middle" class="c-next">
        {{ daysToNext }} 天后 {{ nextName }}
      </text>
    </svg>
  </figure>
</template>

<style scoped>
.ring {
  margin: 0;
  width: 100%;
  max-width: 30rem;
}

.ring.compact {
  max-width: 22rem;
}

svg {
  width: 100%;
  height: auto;
  display: block;
}

a {
  cursor: pointer;
}

.hit {
  stroke: transparent;
  stroke-width: 26;
  stroke-linecap: round;
  pointer-events: stroke;
}

.lab {
  font-size: 12.5px;
  fill: #6b7f74;
  font-family: var(--font-sans);
}

a:hover .lab,
.lab.cur {
  fill: #b86a32;
  font-weight: 700;
}

.c-kicker {
  font-size: 12px;
  letter-spacing: 0.2em;
  fill: #6b7f74;
}

.c-name {
  font-size: 40px;
  font-weight: 700;
  fill: #1b2c24;
  font-family: var(--font-serif);
  letter-spacing: 0.1em;
}

.c-date {
  font-size: 14px;
  fill: #3a5144;
}

.c-next {
  font-size: 12.5px;
  fill: #b86a32;
}
</style>

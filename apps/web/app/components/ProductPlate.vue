<script setup lang="ts">
const props = defineProps<{
  categoryPath?: string
  large?: boolean
}>()

const kind = computed(() => {
  const path = props.categoryPath || ''
  if (/茶/.test(path)) return 'tea'
  if (/水产|蟹|虾|鱼/.test(path)) return 'water'
  if (/粮|米|稻|麦/.test(path)) return 'grain'
  if (/加工|火腿|榨|酒|调味/.test(path)) return 'craft'
  if (/浆果|草莓/.test(path)) return 'berry'
  if (/果品|水果/.test(path)) return 'fruit'
  if (/蔬|菜|菌|菇/.test(path)) return 'veg'
  return 'land'
})

const sky = computed(() => {
  if (kind.value === 'water') return '#8fd4f2'
  if (kind.value === 'craft') return '#f6d7a8'
  if (kind.value === 'grain') return '#f3e2b0'
  return '#7ec8ea'
})

const field = computed(() => {
  if (kind.value === 'water') return '#2f7598'
  if (kind.value === 'craft') return '#c4a15a'
  if (kind.value === 'grain') return '#d7b15a'
  return '#3d9a4a'
})
</script>

<template>
  <div class="plate" :class="{ large }" aria-hidden="true">
    <svg class="scene" viewBox="0 0 360 96" preserveAspectRatio="xMidYMid slice">
      <rect width="360" height="64" :fill="sky" />
      <circle cx="292" cy="26" r="14" fill="#ffe7a3" />
      <circle cx="292" cy="26" r="26" fill="rgba(255,220,120,0.28)" />
      <path d="M0 58c40 10 70-8 120 0s80 16 120 0 70-12 120 4v34H0z" :fill="field" />
      <path d="M0 78c50-8 90 6 150-2s90 8 210 0v18H0z" fill="rgba(0,0,0,0.08)" />
      <g v-if="kind === 'berry'">
        <circle cx="78" cy="62" r="11" fill="#e24b4b" />
        <circle cx="98" cy="56" r="11" fill="#d63c48" />
        <circle cx="90" cy="74" r="11" fill="#c73640" />
        <path d="M90 46c8-12 18-10 16 2" fill="#1f7a3a" />
      </g>
      <g v-else-if="kind === 'fruit'">
        <circle cx="88" cy="64" r="16" fill="#f0a202" />
        <path d="M88 46c10-14 22-10 16 4" fill="#1f7a3a" />
      </g>
      <g v-else-if="kind === 'veg'">
        <path d="M62 82c10-28 14-28 22 0" fill="#2f8a45" />
        <path d="M96 82c10-34 16-34 22 0" fill="#1f7a3a" />
        <path d="M40 84h120" stroke="#6b4a32" stroke-width="6" />
      </g>
      <g v-else-if="kind === 'grain'">
        <path d="M70 82c4-30 8-30 12 0M92 82c4-36 8-36 12 0M114 82c4-26 8-26 12 0" stroke="#f4d36a" stroke-width="4" fill="none" />
      </g>
      <g v-else-if="kind === 'tea'">
        <path d="M64 82c20-32 42-32 56 0-20-10-38-10-56 0z" fill="#1f7a3a" />
        <path d="M118 76c18-20 32-16 38 6-14-4-26-4-38-6z" fill="#2f8a45" />
      </g>
      <g v-else-if="kind === 'water'">
        <path d="M36 60c18-12 28-12 46 0s28 12 46 0 28-12 46 0 28 12 46 0 28-12 46 0v28H36z" fill="#3c8eb4" />
      </g>
      <g v-else-if="kind === 'craft'">
        <rect x="74" y="44" width="30" height="34" rx="4" fill="#a8642c" />
        <path d="M74 48h30c0-10-30-10-30 0z" fill="#8a5224" />
        <circle cx="132" cy="66" r="12" fill="#e24b4b" />
        <circle cx="156" cy="70" r="10" fill="#f0a202" />
      </g>
      <g v-else>
        <path d="M40 80c18-22 32-22 46 0 14-16 30-16 42 0" fill="#2f8a45" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.plate {
  position: relative;
  height: 4.5rem;
  overflow: hidden;
}

.large {
  height: 6.5rem;
}

.scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
</style>

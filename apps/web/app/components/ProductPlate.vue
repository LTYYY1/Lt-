<script setup lang="ts">
const props = defineProps<{
  categoryPath?: string
  large?: boolean
}>()

const kind = computed(() => {
  const path = props.categoryPath || ''
  if (/茶/.test(path)) return 'tea'
  if (/水产|蟹|虾|鱼/.test(path)) return 'water'
  if (/粮|米|稻/.test(path)) return 'grain'
  if (/加工|火腿|榨|酒/.test(path)) return 'craft'
  if (/浆果|草莓/.test(path)) return 'berry'
  if (/果/.test(path)) return 'fruit'
  return 'land'
})
</script>

<template>
  <div class="plate" :class="[kind, { large }]" aria-hidden="true">
    <svg v-if="kind === 'grain'" viewBox="0 0 120 64" class="motif">
      <path d="M28 54c8-16 10-28 8-40M40 52c6-14 6-26 2-38M52 54c4-12 3-24-2-36" />
      <path d="M24 28c6 2 8 2 12 0M36 24c6 2 8 2 12 0M46 22c6 2 8 2 12 0" />
    </svg>
    <svg v-else-if="kind === 'fruit'" viewBox="0 0 120 64" class="motif">
      <circle cx="46" cy="36" r="14" />
      <path d="M46 22c2-8 10-10 16-8M58 16c4 2 6 6 4 10" />
    </svg>
    <svg v-else-if="kind === 'berry'" viewBox="0 0 120 64" class="motif">
      <circle cx="40" cy="36" r="8" />
      <circle cx="54" cy="32" r="8" />
      <circle cx="48" cy="44" r="8" />
      <path d="M48 24c2-6 8-8 12-6" />
    </svg>
    <svg v-else-if="kind === 'tea'" viewBox="0 0 120 64" class="motif">
      <path d="M36 50c8-18 18-28 34-34-8 10-10 20-8 34" />
      <path d="M48 46c6-10 14-16 24-18" />
    </svg>
    <svg v-else-if="kind === 'water'" viewBox="0 0 120 64" class="motif">
      <path d="M18 40c8-8 14-8 22 0s14 8 22 0 14-8 22 0 14 8 22 0" />
      <path d="M18 50c8-6 14-6 22 0s14 6 22 0 14-6 22 0 14 6 22 0" />
    </svg>
    <svg v-else-if="kind === 'craft'" viewBox="0 0 120 64" class="motif">
      <path d="M44 18h20v28H44z" />
      <path d="M40 18h28M48 18c0-6 12-6 12 0" />
    </svg>
    <svg v-else viewBox="0 0 120 64" class="motif">
      <path d="M16 46l18-16 12 10 16-18 14 12 20-16" />
      <path d="M16 54h88" />
    </svg>
  </div>
</template>

<style scoped>
.plate {
  position: relative;
  height: 4.6rem;
  overflow: hidden;
  background:
    radial-gradient(circle at 90% 0%, rgba(125, 190, 224, 0.35), transparent 46%),
    linear-gradient(160deg, #e7f6fb 0%, #e5f3e8 100%);
}

.large {
  height: 5.5rem;
}

.motif {
  position: absolute;
  right: 0.6rem;
  bottom: 0.15rem;
  width: 7.5rem;
  height: 4rem;
  fill: none;
  stroke: var(--teal-deep);
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.55;
}

.large .motif {
  width: 11rem;
  height: 6rem;
  right: 1.2rem;
  opacity: 0.45;
}

.fruit {
  background:
    radial-gradient(circle at 18% 80%, rgba(184, 106, 50, 0.16), transparent 36%),
    linear-gradient(165deg, #f4fbf6 0%, #e7f4ea 100%);
}

.berry {
  background:
    radial-gradient(circle at 80% 20%, rgba(184, 106, 50, 0.18), transparent 40%),
    linear-gradient(165deg, #f7fbf8 0%, #e8f3ea 100%);
}

.tea {
  background: linear-gradient(165deg, #eef3e4 0%, #dce8cf 100%);
}

.water {
  background: linear-gradient(165deg, #eef2ea 0%, #e4ebe0 100%);
}

.grain {
  background: linear-gradient(165deg, #f6f1e4 0%, #e7efd6 100%);
}

.craft {
  background: linear-gradient(165deg, #f4f8f2 0%, #efe6d4 100%);
}
</style>

<script setup lang="ts">
import { SOURCE_TYPE_CONSUMER_LABELS, type SpecialtyProduct } from '../types/specialtyProduct'
import { coverPhotos, coverIntros } from '../utils/coverPhotos'
import { seasonDiscoverText } from '../utils/seasonText'
import { hasReadableArchive } from '../utils/featuredArchives'

const props = defineProps<{ product: SpecialtyProduct; dense?: boolean; brief?: boolean; brandPhoto?: string }>()
const customPhoto=computed(()=>(props.product as any).photo)
const { productFieldCover } = useCatalog()
const fieldCover = computed(() => productFieldCover(props.product.id))
const season = computed(() => seasonDiscoverText(props.product.seasonMonths, props.product.seasonStatus))
const readable = computed(() => hasReadableArchive(props.product))
const place = computed(() => {
  const p = props.product
  return [p.provinceName.replace(/省|市|自治区|壮族|回族|维吾尔/g, ''), p.cityName, p.countyName].filter(Boolean).join(' · ')
})
const category = computed(() => props.product.categoryPath.replace(/·/g, ' / '))
const excerpt = computed(() => {
  const text = (coverIntros[props.product.id] || props.product.summary || '').trim()
  if ((!readable.value && !coverIntros[props.product.id]) || !text || text === '资料待补') return ''
  return text
})
</script>

<template>
  <article class="product-card card" :class="{ dense, brief, stub: !readable }">
    <div v-if="fieldCover" class="media">
      <img :src="fieldCover.mediaUrl" :alt="fieldCover.caption || `${product.name}产地影像`" loading="lazy" />
      <span class="photo-tag">产地实拍</span>
    </div>
    <div v-else-if="customPhoto || brandPhoto || coverPhotos[product.id]" class="media brand-photo">
      <img loading="lazy" :src="customPhoto || brandPhoto || coverPhotos[product.id]" alt="" />
      <span class="photo-tag">{{ coverPhotos[product.id]?.includes('groundnut') ? '植物图谱' : '品类示意图' }}</span>
    </div>
    <ProductPlate :product-id="product.id" v-else :category-path="product.categoryPath" />
    <div class="body">
      <div class="top">
        <p class="place"><span>{{ place }}</span><span class="short-place">{{ product.cityName || product.provinceName }}</span></p>
        <SaveButton mode="favorite" kind="product" :id="product.id" :label="product.name" :href="`/wuchan/${product.id}`" />
      </div>
      <h3>
        <NuxtLink :to="`/wuchan/${product.id}`" class="stretch">{{ product.name }}</NuxtLink>
      </h3>
      <p class="cat">{{ category }}</p>
      <p v-if="excerpt" class="excerpt">{{ excerpt }}</p>
      <p v-if="season" class="season">{{ season }}</p>
      <div class="foot">
        <span class="tag tag-source" :class="`tag-${product.sourceType.toLowerCase()}`">
          {{ SOURCE_TYPE_CONSUMER_LABELS[product.sourceType] }}
        </span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.product-card {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: border-color 0.18s ease, transform 0.18s ease;
}

.product-card:hover {
  border-color: var(--teal);
}

.stretch::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
}

.top :deep(.save-btn) {
  position: relative;
  z-index: 2;
}

.media {
  position: relative;
  aspect-ratio: 16 / 9;
  border-bottom: 1px solid var(--line);
}

.media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.brand-photo {
  aspect-ratio: 16 / 10;
}

.brief .brand-photo {
  aspect-ratio: 3.15 / 1;
}

.photo-tag {
  position: absolute;
  left: 0.7rem;
  bottom: 0.6rem;
  padding: 0.15rem 0.5rem;
  border-radius: 6px;
  background: rgba(255, 253, 248, 0.92);
  font-size: 0.72rem;
  color: var(--ink-soft);
}

.body {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  padding: 1rem 1.1rem 1.05rem;
  flex: 1;
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.place {
  margin: 0;
  font-size: 0.8rem;
  letter-spacing: 0.04em;
  color: var(--ink-muted);
}

h3 {
  margin: 0.2rem 0 0;
  font-size: 1.15rem;
}

.cat {
  margin: 0;
  font-size: 0.85rem;
  color: var(--ink-muted);
}

.excerpt {
  margin: 0.35rem 0 0;
  font-size: 0.86rem;
  line-height: 1.55;
  color: var(--ink-soft);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.stub {
  background: transparent;
}

.season {
  margin: 0.35rem 0 0;
  font-size: 0.85rem;
  color: var(--season);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: auto;
  padding-top: 0.75rem;
}

.tag-source {
  background: var(--bg-subtle);
  color: var(--ink-soft);
}

.tag-public_source {
  background: var(--teal-soft);
  color: var(--teal-deep);
}

.tag-platform_verified {
  background: var(--teal);
  color: #fff;
}

.tag-producer_submitted {
  background: var(--season-bg);
  color: var(--season);
}

.dense .body {
  padding: 0.85rem 0.95rem 0.9rem;
}

.dense h3 {
  font-size: 1.02rem;
}

.brief :deep(.plate) {aspect-ratio:16/9;height:auto}

.brief .cat {
  display: none;
}

.brief .excerpt {
  -webkit-line-clamp: 1;
  margin-top: 0.15rem;
}

.brief .body {
  padding: 0.35rem 0.85rem 0.4rem;
}

.brief h3 {
  font-size: 1.12rem;
}

.brief .foot {
  padding-top: 0.25rem;
}
.product-card .media{aspect-ratio:16/9;overflow:hidden}
.product-card .media img{height:100%;width:100%;object-fit:cover;transition:transform .4s}
.product-card:hover .media img{transform:scale(1.035)}
.product-card h3{font-size:1.38rem;letter-spacing:.04em}
.short-place{display:none}
@media(max-width:600px){.place span:first-child{display:none}.place .short-place{display:inline}.product-card h3{font-size:1.1rem}}
.product-card.card{border:0;background:transparent;box-shadow:none;border-radius:0}
.product-card .media,.product-card :deep(.plate){border-radius:10px;border:none;aspect-ratio:1.56}
.product-card .body{padding:14px 1px 22px;gap:4px;border-bottom:1px solid #dddcd1}
.product-card .place{letter-spacing:.08em;color:#53675b}
.product-card h3{font-size:clamp(21px,1.7vw,28px);margin:0}
.product-card .excerpt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:#556157;line-height:1.8;margin:4px 0;font-size:14px}
.product-card .cat{display:none}.product-card .foot{margin-top:auto}.product-card .photo-tag{background:#1d291dbd;color:#fff;font-size:11px}
.product-card .season{font-size:13px;color:#96512f}
@media(max-width:660px){.product-card h3{font-size:19px}.product-card .body{padding:8px 0 12px}.product-card .media,.product-card :deep(.plate){aspect-ratio:1.22}.product-card .photo-tag{bottom:6px;left:6px}.product-card .excerpt{font-size:13px}}
</style>

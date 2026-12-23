<script setup lang="ts">
import {coverPhotos} from '../../utils/coverPhotos'
import { exactAdcode } from '../../utils/adcode'
import { brandMood } from '../../utils/brandMood'
import { hasReadableArchive } from '../../utils/featuredArchives'

const route = useRoute()
const raw = String(route.params.adcode || '')
const code = exactAdcode(raw)
const { getProvince, productsForProvince, topics, topicProducts, timeline } = useNational()
const { cityRows, productsForCityAdcode } = useCatalog()
const pilotCities = computed(() =>
  cityRows.map((row) => ({
    name: row.name,
    adcode: row.adcode,
    count: productsForCityAdcode(row.adcode).length
  }))
)

const province = code ? getProvince(code) : null
if (!province) {
  throw createError({ statusCode: 404, statusMessage: '没有找到这个省份', fatal: true })
}

const items = productsForProvince(province.adcode).slice().sort((a, b) => Number(hasReadableArchive(b)) - Number(hasReadableArchive(a)))
const readableCount = items.filter((item) => hasReadableArchive(item)).length
const byCategory = computed(() => {
  const map = new Map<string, typeof items>()
  for (const p of items) {
    const key = p.categoryPath.split('·')[0] || '其他'
    map.set(key, [...(map.get(key) || []), p])
  }
  return [...map.entries()]
})

const relatedTopics = computed(() =>
  topics.filter((t) => topicProducts(t).some((p) => p.provinceAdcode === province.adcode))
)

const hereIds = new Set(items.map((item) => item.id))
const elsewhere = computed(() => {
  const seen = new Set<string>()
  const out = []
  for (const topic of relatedTopics.value) {
    for (const item of topicProducts(topic)) {
      if (hereIds.has(item.id) || seen.has(item.id) || !hasReadableArchive(item)) continue
      seen.add(item.id)
      out.push(item)
    }
  }
  return out.slice(0, 4)
})
const leadProduct = items.find((item) => hasReadableArchive(item)) || null
const leadMood = leadProduct ? brandMood(leadProduct.categoryPath) : null
const leadName = leadProduct?.name || items[0]?.name || ''
const placePhoto = province?.adcode === '230000' ? '/brand/brand-northeast.jpg' : '/brand/brand-sky-field.jpg'
const placePhotoNote = province?.adcode === '230000'
  ? '东北平原的品牌画面，不是黑龙江省的实拍。'
  : '用来感受开阔的土地，不是这个省的实拍。'

const silk=province.adcode==='620000'
const city=ref('')
const cities=[...new Set(items.map(p=>p.cityName))]
function visible(p:typeof items[number]){return silk?(!city.value||city.value===p.cityName):isPilot||p.id!==leadProduct?.id}
const isPilot = province.kind === 'pilot'

useHead({ title: `${province.name} · 物产 · 中国物产` })
</script>

<template>
  <div v-if="province" class="place">
  <div class="container page">
    <nav class="crumb muted" aria-label="路径">
      <NuxtLink to="/shengfen">全国省域</NuxtLink>
      <span aria-hidden="true">/</span>
      <span>{{ province.name }}</span>
    </nav>

    <header class="head">
      <div>
        <p class="eyebrow">{{ silk ? '地方志　 /　 第二卷' : isPilot ? '山海辽宁' : items.length ? '从这个省看起' : '还没有收录' }}</p>
        <h1>{{ silk?'甘肃风物志':province.name }}</h1>
        <div v-if="silk" class="silk"><NuxtLink v-for="(slug,label) in {'陇东 · 静宁苹果':'jingning-apple','河西 · 瓜州蜜瓜':'gs-guazhou-melon','陇南 · 武都花椒':'gs-peppercorn'}" :key="slug" :to="'/wuchan/cn-'+slug"><img :src="coverPhotos['cn-'+slug]" alt="品类示意"><strong>{{label}} ↗</strong></NuxtLink></div>
        <Atmosphere v-else :src="placePhoto" :note="placePhotoNote" tall />
        <p class="soft lead">
          <template v-if="silk">从陇东黄土上的果园，沿着河西走廊去寻瓜，再往陇南尝一味椒香。{{cities.length}} 座城市，{{items.length}} 种物产。图片为品类示意。</template>
          <template v-else-if="isPilot">
            辽东山林、黄渤海岸与辽西田野，三条线路串起十四座城。
          </template>
          <template v-else-if="readableCount && leadName">
            先从{{ leadName }}看起。{{ readableCount < items.length ? `另外 ${items.length - readableCount} 条还只有名字。` : '' }}这里还没有核验过的产地。
          </template>
          <template v-else-if="items.length">
            这里有 {{ items.length }} 个名字，介绍还在写。可以先去节气和专题，看已经能读的物产。
          </template>
          <template v-else>
            这个省还没有收录物产。页面保持空白，不去补写一份特产清单。
          </template>
        </p>
      </div>
      <div class="actions">
        <SaveButton mode="follow" kind="province" :id="province.adcode" :label="province.name" :href="`/shengfen/${province.adcode}`" variant="text" />
        <ShareButton :title="`${province.name}的物产`" :href="`/shengfen/${province.adcode}`" />
      </div>
    </header>
    <div v-if="silk" class="towns"><NuxtLink to="/shiling?province=620000">甘肃物产日历 ↗</NuxtLink><button :aria-pressed="!city" @click="city=''">全部</button><button v-for="c in cities" :key="c" :aria-pressed="city===c" @click="city=c">{{c}}</button></div>

    <section v-if="isPilot" class="pilot card">
      <h2>走进辽宁风物志</h2>
      <p class="soft">按城市读物产导读，查阅区域公用品牌名录。</p>
      <div class="pilot-links"><NuxtLink class="btn btn-primary" to="/liaoning">读辽宁风物志 →</NuxtLink>
        <NuxtLink class="btn btn-teal btn-sm" to="#liaoning-cities">十四城入口</NuxtLink>
        <NuxtLink class="btn btn-outline btn-sm" to="/chandi/origin">产地档案</NuxtLink>
        <NuxtLink class="btn btn-outline btn-sm" to="/shengchanzhe">样例生产者</NuxtLink>
      </div>
    </section>

    <section v-if="isPilot" id="liaoning-cities" class="group">
      <h2>辽宁各市</h2>
      <div class="path-row">
        <NuxtLink v-for="city in pilotCities" :key="city.adcode" class="path card" :to="`/chandi/${city.adcode}`">
          <span>{{ city.count }} 种</span>
          <strong>{{ city.name }}</strong>
        </NuxtLink>
      </div>
    </section>

    <NuxtLink v-if="leadProduct && leadMood && !isPilot && !silk" class="feature card" :to="`/wuchan/${leadProduct.id}`">
      <img :src="leadMood.src" alt="" />
      <div>
        <p class="eyebrow">这个省先读这一条</p>
        <h2>{{ leadProduct.name }}</h2>
        <p>{{ leadProduct.summary }}</p>
        <span class="tag">公开资料整理 · 不是已核验的产地</span>
        <p class="fine">
          {{ leadProduct.id === 'cn-wuchang-rice' ? '图是品牌氛围，不是五常的稻田实拍。' : leadMood.note }}
        </p>
      </div>
    </NuxtLink>

    <section
      v-for="[name, list] in byCategory"
      v-show="list.some(visible)"
      :key="name"
      class="group"
    >
      <h2>{{ name }}</h2>
      <div class="grid-products">
        <ProductCard
          v-for="p in list.filter(visible)"
          :key="p.id"
          :product="p"
        />
      </div>
    </section>

    <section v-if="elsewhere.length" class="group">
      <h2>同类，在别的省</h2>
      <p class="soft aside">来自已经写过的专题，方便对照。它们不是{{ province.name }}的物产。</p>
      <div class="grid-products">
        <ProductCard v-for="p in elsewhere" :key="p.id" :product="p" />
      </div>
    </section>

    <section class="group paths">
      <h2>继续看</h2>
      <div class="path-row">
        <NuxtLink class="path card" :to="`/jieqi?term=${encodeURIComponent(timeline.current.name)}`">
          <span>此刻节气</span>
          <strong>{{ timeline.current.name }}</strong>
        </NuxtLink>
        <NuxtLink v-for="t in relatedTopics" :key="t.slug" class="path card" :to="`/zhuanti/${t.slug}`">
          <span>专题</span>
          <strong>{{ t.title }}</strong>
        </NuxtLink>
        <NuxtLink v-if="isPilot" class="path card" to="/jijie">
          <span>辽宁月份</span>
          <strong>物产日历</strong>
        </NuxtLink>
        <NuxtLink class="path card" to="/shengfen">
          <span>其他地方</span>
          <strong>全国省域</strong>
        </NuxtLink>
      </div>
    </section>

    <section v-if="!items.length" class="group">
      <NuxtLink class="btn btn-outline" to="/shengfen">回到全国省域</NuxtLink>
    </section>
  </div>
  </div>
</template>

<style scoped>
.place {
  background:
    radial-gradient(circle at 88% 0%, rgba(255, 214, 120, 0.45), transparent 12rem),
    linear-gradient(180deg, #c8ecc0 0%, #f4faf6 22rem);
}

.feature {
  margin-top: 0.4rem;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
  overflow: hidden;
}

.feature img {
  width: 100%;
  height: 100%;
  min-height: 16rem;
  object-fit: cover;
}

.feature div {
  padding: 1.3rem 1.4rem 1.4rem;
}

.feature h2 {
  font-size: clamp(1.6rem, 3vw, 2.1rem);
  margin: 0.15rem 0 0.55rem;
}

.feature p {
  margin: 0 0 0.75rem;
  color: var(--ink-soft);
}

.fine {
  margin-top: 0.7rem !important;
  font-size: 0.78rem;
  color: var(--ink-muted);
}

@media (max-width: 720px) {
  .feature {
    grid-template-columns: 1fr;
  }
}
.crumb {
  display: flex;
  gap: 0.5rem;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 1.5rem;
  flex-wrap: wrap;
}

h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.55rem;
}

.lead {
  max-width: 42rem;
  margin: 0 0 0.5rem;
}

.actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.pilot {
  margin-top: 1.5rem;
  padding: 1.25rem 1.4rem;
}

.pilot h2 {
  font-size: 1.2rem;
  margin-bottom: 0.3rem;
}

.pilot-links {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.group {
  margin-top: 2.5rem;
}

#liaoning-cities {
  scroll-margin-top: calc(var(--app-header-height) + 0.75rem);
}

.group h2 {
  font-size: 1.4rem;
  margin-bottom: 1rem;
}

.aside {
  margin: -0.4rem 0 0.9rem;
}

.path-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
  gap: 0.75rem;
}

.path {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  padding: 0.9rem 1rem;
}

.path span {
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  color: var(--ink-muted);
}

.path strong {
  font-family: var(--font-serif);
  font-size: 1.05rem;
}
.head:has(.silk){gap:10px}.head>div:first-child:has(.silk){width:100%;min-width:0}.head:has(.silk) .lead{max-width:unset;margin:14px 0}.head:has(.silk) .actions{margin-bottom:14px}.silk{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:9px;margin-top:18px}
.silk a{position:relative;border-radius:14px;overflow:hidden;min-width:0;background:#3c2b17}
.silk img{width:100%;height:clamp(180px,22vw,310px);object-fit:cover;display:block}
.silk strong{position:absolute;bottom:0;left:0;width:100%;padding:46px 14px 16px;color:white;background:linear-gradient(transparent,#1c1a10d9);font:600 clamp(15px,1.4vw,20px)/1.6 var(--font-serif)}
.towns{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.towns button,.towns a{border:0;border-radius:30px;background:#eeebdd;padding:10px 17px;color:#334a35;cursor:pointer;font:inherit}.towns button[aria-pressed=true]{background:#28543f;color:white}
@media(max-width:680px){.silk{grid-template-columns:1fr 1fr}.silk a:first-child{grid-column:1/-1}.silk a:not(:first-child) img{height:130px}.silk strong{padding:36px 7px 8px;font-size:14px}.towns button{padding:8px 13px}}
</style>

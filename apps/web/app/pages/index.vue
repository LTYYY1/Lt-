<script setup lang="ts">
import termNotes from '../data/termNotes.json'
import { coverPhotos } from '../utils/coverPhotos'
import { FIRST_BATCH_IDS, hasReadableArchive } from '../utils/featuredArchives'

const {
  allProducts,
  provinceRows,
  timeline,
  topics,
  topicProducts,
  productsForTerm,
  getProduct,
  editorial,
  isShelved
} = useNational()
const { producers } = useCatalog()
const term = computed(() => timeline.current)
const todayNote=computed(()=>({...termNotes[term.value.name as keyof typeof termNotes],...stories.value[term.value.name]}))
const inSeason = computed(() => productsForTerm(timeline.current))

const readable = computed(() =>
  allProducts
    .filter((item) => hasReadableArchive(item) && !isShelved(item.id))
    .sort((a, b) => {
      const ai = FIRST_BATCH_IDS.indexOf(a.id)
      const bi = FIRST_BATCH_IDS.indexOf(b.id)
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
    })
)
const inSeasonReadable = computed(() => {
  const ids = new Set(inSeason.value.map((item) => item.id))
  return readable.value.filter((item) => ids.has(item.id))
})
const slide = ref(0)
import {slides} from '../utils/homeScenes'
const stories=computed(()=>(editorial.value as any)?.stories||{})
const scene = computed(()=>({...slides[slide.value],...stories.value["slide"+slide.value]}))
const heroPicks = computed(() => (inSeasonReadable.value.length ? inSeasonReadable.value : readable.value).slice(0, 3))
const weekPicks = computed(() => {
  const features = (editorial.value?.homepage || []).filter((item) => item.enabled)
  if (features.length) {
    return features
      .map((item) => getProduct(item.productId))
      .filter((item): item is NonNullable<typeof item> => !!item && !isShelved(item.id) && !heroPicks.value.some(p=>p.id===item.id))
  }
  const shown = new Set(heroPicks.value.map((item) => item.id))
  return readable.value.filter((item) => !shown.has(item.id))
})
const provinceCountWithSamples = computed(() => provinceRows.filter((r) => r.count > 0).length)
const readableCount = computed(() => readable.value.length)

const topicCards = computed(() =>
  topics
    .map((topic) => {
      const items = topicProducts(topic)
      const ready = items.filter((item) => hasReadableArchive(item))
      return {
        ...topic,
        count: items.length,
        readableCount: ready.length,
        readableNames: ready.slice(0, 3).map((item) => item.name),
        provinceCount: new Set(items.map((item) => item.provinceAdcode)).size
      }
    })
    .sort((a, b) => b.readableCount - a.readableCount || b.count - a.count)
)

const producerSample = computed(() => producers.slice(0, 3))
useHead({ title: '中国物产 · 一方水土，一方好物' })
</script>

<template>
  <div>

    <section class="vista">
      <img :src="'/brand/brand-'+scene.photo+'.jpg'" alt="" fetchpriority="high">
      <div class="container panorama">
        <div aria-live="polite">
          <span class="caption">——　{{ scene.label }}　卷{{ ['一','二','三'][slide] }}</span>
          <h1>{{ scene.title[0] }}<br>{{ scene.title[1] }}</h1>
          <p>{{ scene.copy }}</p>
          <NuxtLink class="action" :to="scene.to">{{ scene.action }}　　 →</NuxtLink>
          <NuxtLink to="/riji" class="read-diary">翻看生产日记 ↗</NuxtLink>
        </div>
        <div class="dial">
          <SolarTermRing :terms="timeline.yearTerms" :current-name="term.name" :current-date="term.date"
            :next-name="timeline.next.name" :days-to-next="timeline.daysToNext" linked />
          <NuxtLink to="/jieqi" :aria-label="term.name+'时令'" class="dial-link"/>
        </div>
      </div>
      <div class="container controls">
        <button aria-label="上一幅" @click="slide=(slide+2)%3">←</button>
        0{{ slide+1 }}　/　03
        <button aria-label="下一幅" @click="slide=(slide+1)%3">→</button>
        <span>{{ scene.label }} · 示意图</span>
      </div>
    </section>
    <FieldStrip home />
    <section class="section container">
      <div class="row-title">
        <h2>{{ inSeasonReadable.length ? term.name+'正当时' : '物产精选' }}</h2>
        <NuxtLink to="/jieqi">全年二十四节气　↗</NuxtLink>
      </div>
      <div class="features">
        <ProductCard v-for="item in heroPicks" :key="item.id" :product="item" brief :brand-photo="coverPhotos[item.id]" />
      </div>
    </section>

    <NuxtLink to="/jieqi#meal" class="container dining">
      <span>节气餐桌　 /　 {{ term.name }}</span>
      <strong>{{ todayNote.dish }}</strong>
      <p>{{ todayNote.meal }}</p><b>↗</b>
    </NuxtLink>
    <section id="china-map" class="section container">
      <div class="province-story">
        <div class="river"><span>地方志　 /　 第一卷</span><h2>辽宁风物志</h2>
          <p>沿黄海寻一口鲜，进山林拾一捧榛子，回到辽河边，等一碗新米饭。</p>
          <NuxtLink to="/liaoning">读十四座城　 →</NuxtLink>　<NuxtLink to="/shengfen/620000">下一卷 · 甘肃 →</NuxtLink>
          <NuxtLink to="/ditu#nation">全国地图　 ↗</NuxtLink>
        </div>
        <div class="coast"><small>风景示意图</small></div>
      </div>
    </section>

    <section class="section container">
      <div class="section-head-row">
        <div>
          <p class="eyebrow">风物选读</p>
          <h2>从南到北的地方风味</h2>
          <p class="lead">从品种、产地和时令，读懂一方风土。</p>
        </div>
        <NuxtLink class="btn btn-outline" to="/wuchan">全部物产</NuxtLink>
      </div>
      <div v-if="weekPicks.length" class="grid-products">
        <ProductCard v-for="item in weekPicks.slice(0, 4)" :key="item.id" :product="item" />
      </div>
      <p v-else class="empty-block muted">这一栏暂时没有更多已写好的档案。</p>
    </section>

    <section class="section container">
      <div class="section-head-row">
        <div>
          <p class="eyebrow">生产者</p>
          <h2>在地的人</h2>
          <p class="lead">从种植、采收到加工，认识物产背后的人。样例档案单独标注。</p>
        </div>
        <NuxtLink class="btn btn-outline" to="/shengchanzhe">全部生产者</NuxtLink>
      </div>
      <div class="producer-grid">
        <NuxtLink v-for="p in producerSample" :key="p.id" class="producer-card card" :to="`/shengchanzhe/${p.id}`">
          <span class="tag" :class="p.sampleKind === 'editorial_fiction' ? 'tag-fiction' : 'tag-sample'">{{ p.uiLabel }}</span>
          <h3>{{ p.name }}</h3>
          <p class="soft">{{ p.location.text }}</p>
        </NuxtLink>
      </div>
    </section>

    <section class="section container section-last">
      <div class="section-head-row">
        <div>
          <p class="eyebrow">专题</p>
          <h2>风味专题</h2>
          <p class="lead"></p>
        </div>
        <NuxtLink class="btn btn-outline" to="/zhuanti">全部专题</NuxtLink>
      </div>
      <div class="topic-grid">
        <NuxtLink v-for="t in topicCards.filter(t=>t.readableCount).slice(0, 4)" :key="t.slug" :to="`/zhuanti/${t.slug}`" class="topic card">
          <h3>{{ t.title }}</h3>
          <p>{{ t.subtitle }}</p>
          <span class="topic-meta">
            <template v-if="t.readableCount">可阅读 {{ t.readableNames.join('、') }}</template>
            <template v-else>介绍还在写</template>
          </span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.vista{position:relative;isolation:isolate;color:white;padding:80px 0 24px}
.vista>img,.vista:before{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.vista:before{content:'';z-index:-1;background:linear-gradient(90deg,#0b261eca,transparent 70%),linear-gradient(#142d3c91,transparent 52%,#10230e97)}
.panorama,.controls,.row-title{display:flex;justify-content:space-between;align-items:center}
.panorama{height:clamp(470px,38vw,600px);position:relative}
.caption{color:#ffe2ab;letter-spacing:3px}
h1{font:600 clamp(56px,6vw,92px)/1.18 STKaiti,KaiTi,var(--font-serif);margin:18px 0;letter-spacing:.06em;color:white}
.vista p{font-size:17px;letter-spacing:2px}
.action{display:inline-block;padding:13px 25px;background:#fffdf2;color:#163729;border-radius:32px;margin-top:12px}
.dial{width:min(35vw,430px);margin-right:4vw;position:relative;filter:drop-shadow(0 1px 3px #162817)}
.dial :deep(svg>circle:nth-child(2)){fill:#0b241e40}
.dial :deep(text){fill:white;font-size:15px}
.dial :deep(.c-name){font-size:44px}
.dial :deep(.lab.cur){fill:#ffdd91}
.dial :deep(a circle){fill:#fff}
.dial :deep(a circle[r="11"]){fill:#ffb443}
.dial-link{position:absolute;inset:25%;border-radius:100%}
.controls{justify-content:start;gap:12px;font-size:13px}
.controls button{width:40px;height:40px;border:1px solid #fff9;border-radius:50%;background:#10281626;color:white;cursor:pointer}
.controls button:hover{background:#ffffff48}
.controls span,.banner small{margin-left:auto}
.section{padding:42px 0 0}.section-last{padding-bottom:48px}
.row-title{margin-bottom:20px}.row-title h2,.banner h2{font-size:clamp(24px,3vw,34px);margin:0}
.features{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}
.banner{display:block;color:white;background:linear-gradient(90deg,#12362df2,#092b2522),url(/brand/brand-water.jpg) center/cover;padding:38px;border-radius:12px}
.banner h2{margin:10px 0;color:white}.banner small{float:right}
@media(max-width:760px){
.vista{padding:64px 0 18px}.panorama{height:462px;align-items:start;padding-top:40px}
h1{font-size:46px}.vista p,.caption{font-size:14px;letter-spacing:0}
.action{padding:10px 18px;margin-top:4px;font-size:14px}
.dial{position:absolute;right:0;bottom:0;width:160px;margin:0}
.dial :deep(g text),.dial :deep(.c-next),.dial :deep(.c-date){display:none}
.dial :deep(g:nth-of-type(6n+4) text),.dial :deep(.c-kicker){display:block;font-size:26px}
.dial :deep(.c-name){font-size:58px;transform:translateY(18px)}
.dial-link{inset:0}.controls{font-size:11px;gap:8px}.controls button{width:34px;height:34px}
.section{padding-top:25px}.features{grid-template-columns:1fr 1fr;gap:12px}
.features :deep(.body){padding:10px}.features :deep(.excerpt){display:none}
.features :deep(article:last-child:nth-child(odd)){grid-column:1/-1}
.row-title a{font-size:12px}.banner{padding:20px}
}
.topic-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 1rem;
}

.topic {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 1.25rem 1.3rem 1.2rem;
  transition: border-color 0.15s ease;
}

.topic:hover {
  border-color: var(--teal);
}

.topic h3 {
  font-size: 1.2rem;
}

.topic p {
  margin: 0;
  font-size: 0.9rem;
  color: var(--ink-soft);
  line-height: 1.65;
}

.topic-meta {
  margin-top: auto;
  padding-top: 0.5rem;
  font-size: 0.8rem;
  color: var(--ink-muted);
}

.row-actions {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.city-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.city-chip {
  display: inline-flex;
  align-items: baseline;
  gap: 0.5rem;
  padding: 0.5rem 0.95rem;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  background: var(--bg-elevated);
  transition: border-color 0.15s ease;
}

.city-chip:hover {
  border-color: var(--teal);
}

.city-chip strong {
  font-family: var(--font-serif);
  font-weight: 600;
}

.city-chip span {
  font-size: 0.8rem;
  color: var(--ink-muted);
}

.producer-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 1rem;
}

.producer-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.45rem;
  padding: 1.1rem 1.2rem 1.2rem;
  transition: border-color 0.15s ease;
}

.producer-card:hover {
  border-color: var(--teal);
}

.producer-card h3 {
  font-size: 1.1rem;
}

.producer-card .soft {
  margin: 0;
  font-size: 0.9rem;
}

.province-story{display:grid;grid-template-columns:43% 57%;background:#183e35;color:#fcf8eb}
.river{padding:clamp(32px,4vw,70px)}.river span{font-size:13px;color:#efd39e;letter-spacing:4px}
.river h2{font:600 clamp(36px,4vw,65px) STKaiti,KaiTi,var(--font-serif);margin:20px 0}
.river p{line-height:2;margin-bottom:28px;color:#e5ece3}
.river a{display:inline-block;margin:0 24px 8px 0;border-bottom:1px solid #f8e9c5;padding-bottom:5px;font-size:14px}
.coast{background:url(/brand/brand-water.jpg) center/cover;position:relative}
.coast small{position:absolute;bottom:10px;right:12px;background:#0b211f9c;padding:3px 6px}
@media(max-width:760px){.province-story{grid-template-columns:1fr}.coast{grid-row:1;height:185px}.river{padding:22px}.river h2{margin:10px 0}.river p{font-size:14px;margin:8px 0 15px}}
.dining{margin-top:26px;display:grid;align-items:center;grid-template-columns:auto 1fr 1.8fr auto;gap:26px;background:#f1ead9;padding:28px 3%}
.dining strong{font:600 clamp(19px,1.65vw,28px) var(--font-serif)}.dining span,.dining b{color:#934224;letter-spacing:.08em}
.dining p{margin:0;line-height:1.9;color:#534f43}.dining b{font-size:26px}
@media(max-width:820px){.dining{grid-template-columns:1fr auto;gap:10px;padding:20px}.dining strong,.dining p{grid-column:1/-1}.dining b{grid-row:1;grid-column:2}.dining p,.dining span{font-size:14px}}
.read-diary{display:inline-block;color:white;margin-left:18px;font-weight:600;border-bottom:1px solid #fff9;padding-bottom:4px;font-size:15px}
</style>

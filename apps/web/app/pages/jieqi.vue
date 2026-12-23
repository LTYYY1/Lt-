<script setup lang="ts">
import termNotes from '../data/termNotes.json'
import { seasonArt } from '../utils/seasonArt'
import { coverPhotos, coverIntros } from '../utils/coverPhotos'
import { SOLAR_TERM_SOURCE_NOTE } from '../utils/solarTerms'
import { seasonRangeLabel } from '../utils/seasonText'
import { hasReadableArchive } from '../utils/featuredArchives'

const route = useRoute()
const router = useRouter()
const { timeline, productsForTerm, termMonths, editorial } = useNational()

const terms = timeline.yearTerms
const selectedName = computed(() => {
  const q = typeof route.query.term === 'string' ? route.query.term : ''
  return terms.some((t) => t.name === q) ? q : timeline.current.name
})
const selected = computed(() => terms.find((t) => t.name === selectedName.value) || timeline.current)
const isCurrent = computed(() => selected.value.date === timeline.current.date)
const months = computed(() => termMonths(selected.value))

const items = computed(() => productsForTerm(selected.value))
const readableItems = computed(() => items.value.filter((item) => hasReadableArchive(item)))
const draftItems = computed(() => items.value.filter((item) => !hasReadableArchive(item) && !coverIntros[item.id] && item.id!==feature.value?.id))
const provinceCount = computed(() => new Set(items.value.map((p) => p.provinceAdcode)).size)

const selectedIndex = computed(() => terms.findIndex((t) => t.name === selected.value.name))
const prevTerm = computed(() => terms[(selectedIndex.value + terms.length - 1) % terms.length])
const nextTerm = computed(() => terms[(selectedIndex.value + 1) % terms.length])
const harvestPlaces = computed(() => {
  const places = new Map<string, string[]>()
  for (const item of readableItems.value) {
    const list = places.get(item.provinceName) || []
    if (list.length < 3) list.push(item.name)
    places.set(item.provinceName, list)
  }
  return [...places.entries()].slice(0, 6)
})

function pick(name: string) {
  router.replace({ query: { term: name } })
  window.scrollTo({top:0})
}

const palette = computed(()=>seasonArt[selected.value.name])
const feature = computed(() => {
  const list = items.value.filter(p=>p.id!=="ln-pj-puffer" && (hasReadableArchive(p)||coverIntros[p.id]))
  const picks:Record<string,string>={小暑:'ln-sy-xinmin-xiaoliangshan-watermelon',大暑:'ln-dd-fengcheng-blueberry',秋分:'ln-cy-millet',处暑:'ln-jz-beizhen-grape',霜降:'ln-sy-kangping-sweetpotato',立夏:'ln-cy-lingyuan-cucumber'}
  return list.find(p=>p.id===(picks[selected.value.name] || palette.value[4])) || list.find(p=>coverPhotos[p.id]) || list[0]
})
const essay = computed(()=>({...termNotes[selected.value.name as keyof typeof termNotes],...(editorial.value as any)?.stories?.[selected.value.name]}))
const seasonImages:Record<string,string> = {
  立春:'brand/brand-soil.jpg',雨水:'brand/brand-water.jpg',惊蛰:'brand/brand-orchard.jpg',
  春分:'photographs/longjing.jpg',清明:'photographs/tea.jpg',谷雨:'brand/brand-sky-field.jpg',
  立夏:'photographs/cucumber.jpg',小满:'photographs/cherrytree.webp',芒种:'photographs/lychee.jpg',
  夏至:'photographs/lycheetree.webp',小暑:'photographs/watermelon.jpg',大暑:'photographs/blueberries.jpg',
  立秋:'photographs/raspberry.jpg',处暑:'photographs/grapes.webp',白露:'brand/pear.svg',
  秋分:'photographs/millet.webp',寒露:'photographs/japonica.webp',霜降:'photographs/sweetpotato.jpg',
  立冬:'brand/brand-ham.jpg',小雪:'brand/brand-northeast.jpg',大雪:'photographs/wintervine.webp',
  冬至:'brand/brand-orange.jpg',小寒:'brand/brand-strawberry.jpg',大寒:'brand/brand-winter.jpg'
}
const art = computed(()=> (seasonImages[selected.value.name] && '/'+seasonImages[selected.value.name]) ||
  '/brand/brand-'+essay.value.scene+'.jpg')
const heading = computed(()=>essay.value.title)
const chapters = computed(()=>items.value
  .filter(p=>p.id!==feature.value?.id && p.id!=='ln-pj-puffer' && (coverIntros[p.id] || hasReadableArchive(p)))
  .sort((a,b)=>Number(!!coverPhotos[b.id])-Number(!!coverPhotos[a.id])))
const strip = computed(()=>Array.from({length:9},(_,i)=>terms[(selectedIndex.value+terms.length+i-4)%terms.length]))


useHead({ title: '二十四节气与时令物产 · 中国物产' })
</script>

<template>
  <div class="season-page" :style="{'--accent':palette[2],'--wash':palette[3]}" :class="`tone-${selected.season}`">
  <div class="container page">
    <section class="almanac" aria-live="polite">
      <div>
        <p class="rubric">——　岁时食笺　·　{{ selected.month }} 月 {{ selected.day }} 日前后</p>
        <h1>{{ selected.name }}，<br>{{ heading }}</h1>
        <p class="essay">{{ essay.intro }}</p>
        <NuxtLink v-if="feature" :to="'/wuchan/'+feature.id" class="read">认识{{ feature.name }}　 →</NuxtLink>
      </div>
      <div class="moon" :style="{backgroundImage:'url('+art+')'}">
        <span>{{ selected.season }} · {{ selected.name }}</span><small>{{ art.endsWith('svg') ? '节气插画' : '节气示意图' }}</small>
      </div>
    </section>
    <nav class="strip" aria-label="相邻节气">
      <button v-for="t in strip" :key="t.date" :aria-pressed="t.name===selected.name" @click="pick(t.name)">{{ t.name }}</button>
    </nav>
    <FieldStrip :products="items.map(item=>item.id)" />
    <section class="meal" id="meal">
      <div><span>节气餐桌　 /　 {{ selected.name }}</span><h2>{{ essay.dish }}</h2></div>
      <p>{{ essay.meal }}</p>
    </section>
    <details class="year">
      <summary>切换全年节气　·　{{ selected.season }}季</summary>
      <div>
        <button v-for="t in terms" :key="t.date" :aria-pressed="t.name===selected.name"
          :style="{'--tone':seasonArt[t.name][2]}" @click="pick(t.name)">{{ t.name }}<br><small>{{ t.month }}/{{ t.day }}</small></button>
      </div>
    </details>
    <section class="all" id="term-results" v-if="chapters.length">
      <h2>{{ selected.name }}风物</h2>
      <div class="grid-products">
        <ProductCard v-for="p in chapters" :key="p.id" :product="p" :brand-photo="coverPhotos[p.id]" />
      </div>
      <p class="soft">产季仅供参考，实际上市时间因地而异。<NuxtLink to="/jijie">查看辽宁物产日历 →</NuxtLink></p>
    </section>
    <div class="layout">
      <div class="ring-col">
        <SolarTermRing
          :terms="terms"
          :current-name="timeline.current.name"
          :current-date="timeline.current.date"
          :next-name="timeline.next.name"
          :days-to-next="timeline.daysToNext"
          linked
          size="compact"
        />
        <p class="local-note">圆环中橙色为今天所在的节气；点击任一节气查看。</p>
      </div>

      <section class="detail" aria-live="polite">
        <p class="eyebrow">{{ isCurrent ? '此刻' : '已选节气' }} · {{ selected.season }}</p>
        <h2>{{ selected.name }}</h2>
        <p class="when">
          {{ selected.year }} 年 {{ selected.month }} 月 {{ selected.day }} 日前后
          <span class="tag">日期为推算</span>
        </p>
        <p class="soft">
          {{ selected.name }}在{{ selected.season }}季，前后大约是 {{ seasonRangeLabel(months) }}。
          有 {{ items.length }} 种物产的产季月份落在这段时间，来自 {{ provinceCount }} 个省份。
        </p>
        <div class="term-nav">
          <button type="button" class="btn btn-ghost" @click="pick(prevTerm.name)">上一个 · {{ prevTerm.name }}</button>
          <button type="button" class="btn btn-ghost" @click="pick(timeline.current.name)">回到当前节气</button>
          <button type="button" class="btn btn-ghost" @click="pick(nextTerm.name)">下一个 · {{ nextTerm.name }}</button>
        </div>
        <div v-if="readableItems.length" class="answers">
          <p><strong>这时节可以看的物产：</strong>{{ readableItems.slice(0, 4).map((item) => item.name).join('、') }}</p>
          <p v-if="harvestPlaces.length"><strong>产季月份落到这些地方：</strong>{{ harvestPlaces.map(([place, names]) => `${place}（${names.join('、')}）`).join('；') }}</p>
        </div>
        <details class="src">
          <summary>日期怎么来的</summary>
          <p>{{ SOLAR_TERM_SOURCE_NOTE }}</p>
          <p>节气介绍与餐桌建议为编辑选读。气候和采收时间各地有别，具体产季请查看物产档案。</p>
        </details>
      </section>
    </div>

    <section class="all" v-if="draftItems.length">
      <h2 class="draft-title">当季目录</h2>
      <p class="soft">按产季月份收录，详细介绍待补充。</p>
      <ul v-if="draftItems.length" class="draft-list">
        <li v-for="p in draftItems" :key="p.id">
          <NuxtLink :to="`/wuchan/${p.id}`">{{ p.name }}</NuxtLink>
          <span class="muted">{{ p.provinceName }}</span>
        </li>
      </ul>
      <p v-else class="muted">这段时间没有更多名字。</p>
    </section>
  </div>
  </div>
</template>

<style scoped>
.season-page {
  min-height: 70vh;
}

.season-page{background:radial-gradient(ellipse 42% 450px at 70% 300px,var(--wash),transparent),linear-gradient(#f8f1e3 580px,#fffdf7 800px);color:#422e22}
.almanac{display:flex;align-items:center;justify-content:space-between;padding:44px 9% 60px 5%}
.almanac h1{font-size:clamp(54px,6vw,88px);letter-spacing:.07em;margin:16px 0}
.rubric{color:var(--accent);letter-spacing:2px}
.read,.moon span{display:inline-block;background:var(--accent);color:white;padding:12px 24px;margin-top:12px}
.moon{width:min(35vw,425px);aspect-ratio:1;border-radius:50%;outline:1px solid var(--accent);outline-offset:10px;background:center/cover;position:relative}
.moon span{position:absolute;right:-10%;writing-mode:vertical-rl;font:24px var(--font-serif);letter-spacing:6px;border:3px double #ffe7bc;padding:14px 7px}
.moon small{position:absolute;bottom:0;right:-12%}
.strip{display:flex;justify-content:space-between;padding:18px 0;border-block:1px solid #cbb99c}
.strip button{cursor:pointer;background:none;color:inherit;border:none;border-radius:50%;width:54px;height:54px}
.strip button[aria-pressed=true],.strip button:hover{background:var(--accent);color:white}
@media(max-width:760px){
.almanac{display:block;padding:0 2% 38px}.almanac h1{font-size:clamp(30px,8vw,42px);margin:10px 0}
.almanac br,.strip button:nth-child(-n+2),.strip button:nth-last-child(-n+2){display:none}
.almanac p{font-size:14px;margin:6px 0}.moon{width:60vw;margin:34px auto 0}.moon span{font-size:18px;right:-14%}
.moon small{font-size:11px;right:-17%}.strip{padding:10px 0}.strip button{font-size:14px;width:46px;height:46px}
}
h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  margin-bottom: 0.55rem;
}

.term-nav,
.answers {
  display: grid;
  gap: 0.45rem;
  margin-top: 0.8rem;
}

.term-nav {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.lead {
  max-width: 42rem;
  margin: 0 0 2rem;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 22rem) minmax(0, 1fr);
  gap: 2rem 3rem;
  align-items: center;
}

.ring-col {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.detail h2 {
  font-size: 2.2rem;
  margin-bottom: 0.4rem;
}

.when {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  margin: 0 0 0.8rem;
  color: var(--season);
  font-weight: 600;
}

.src {
  margin: 0.6rem 0 0;
  font-size: 0.8rem;
  color: var(--ink-muted);
  line-height: 1.7;
}

.all {
  margin-top: 3rem;
}

.all h2 {
  font-size: 1.4rem;
  margin-bottom: 1rem;
}

.draft-title {
  margin-top: 1.6rem;
}

.draft-list {
  list-style: none;
  margin: 0.6rem 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
  gap: 0.35rem 1rem;
}

.draft-list a {
  margin-right: 0.4rem;
  color: var(--teal-deep);
}

#term-results {
  scroll-margin-top: calc(var(--app-header-height) + 0.75rem);
}

@media (max-width: 860px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
.year{margin:18px 0;color:var(--accent)}
.year summary{cursor:pointer;width:fit-content}
.year div{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:10px;margin-top:14px}
.year button{cursor:pointer;color:var(--tone);background:#fffaf0;border:1px solid var(--tone);border-radius:8px;min-height:44px}
.year button[aria-pressed=true],.year button:hover{background:var(--tone);color:white}
.moon:before{content:'';position:absolute;inset:-22px;border:1px dashed var(--accent);opacity:.45;border-radius:100%}
.moon small{background:#fffcf5e6;border-radius:3px;padding:2px 6px}
@media(max-width:760px){.moon:before{inset:-16px}.moon span{font-size:16px;max-height:88%;letter-spacing:3px}}
.almanac .essay{max-width:25em;color:#414d40;line-height:2;font-size:17px;padding-right:20px}
.almanac .moon{flex:none}
.meal{display:grid;grid-template-columns:2fr 3fr;align-items:center;gap:4%;border-bottom:1px solid #bfae8d77;padding:32px 4%}
.meal span{color:var(--accent);font-size:13px;letter-spacing:.16em}
.meal h2{font-size:clamp(24px,2.3vw,36px);margin-top:8px}
.meal p{font:500 clamp(17px,1.3vw,21px)/1.95 var(--font-serif);margin:0}
#term-results .grid-products{grid-template-columns:repeat(3,minmax(0,1fr));gap:26px}
@media(max-width:760px){.meal{display:block;padding:24px 2%}.meal p{margin-top:12px}.almanac .essay{font-size:15px;padding-right:0;line-height:1.8}#term-results .grid-products{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}}
</style>

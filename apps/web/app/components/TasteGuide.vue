<script setup>
import tips from '../data/tasteGuide.json'
import albums from '../data/atlasPhotos.json'
const props=defineProps({product:Object})
const guide=computed(()=>tips[props.product.id])
const photos=computed(()=>albums[guide.value?.group]||[])
const current=ref(0),viewer=ref()
const shot=computed(()=>photos.value[current.value])
function step(dir){ current.value=(current.value+dir+photos.value.length)%photos.value.length }
function open(i){current.value=i;viewer.value.showModal()}
</script>
<template>
<section v-if="guide" class="notebook">
 <div class="top"><div><small>风物手记　 /　 {{product.cityName}}</small><h2>{{product.categoryId==='cat-herb'?'从山地到药材':'从产地到餐桌'}}</h2></div>
 <NuxtLink :to="{path:'/shiling',query:{left:product.id}}">与同类对比 ↗</NuxtLink></div>
 <p v-if="guide.aliases">又称 {{guide.aliases}}</p>
 <p v-if="guide.story">{{guide.story}}</p>
 <p v-if="guide.group===2">图中百合属植物用于形态参考，食用请选正规渠道的食用百合。</p>
 <div class="photos">
  <button v-for="(s,i) in photos" :key="s.src" @click="open(i)" :aria-label="'放大品类示意图 '+(i+1)"><img loading="lazy" :src="s.src" alt=""><span>0{{i+1}}　＋</span></button>
 </div>
 <small>品类与相关植物示意 · 品种、拍摄地可能不同 · 点击看大图与署名</small>
 <dialog ref="viewer" @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)" @click.self="viewer.close()">
  <template v-if="shot">
   <div class="top"><button @click="step(-1)">← 上一张</button>{{current+1}} / {{photos.length}}<button @click="step(1)">下一张 →</button><button @click="viewer.close()">关闭 ×</button></div>
   <img :src="shot.src" :alt="shot.title">
   <p><a :href="shot.url" target="_blank" rel="noopener">{{shot.title}} ↗</a> · {{shot.author}} · <a :href="shot.link||shot.url" target="_blank" rel="noopener">{{shot.license}}</a> · 缩放转码</p>
  </template>
 </dialog>
 <div class="notes">
  <article v-for="([label,value],i) in [['怎么挑',guide.buy],['怎么存',guide.keep],[product.categoryId==='cat-herb'?'使用提示':'怎么吃',guide.eat]]" :key="label"><small>0{{i+1}}</small><h3>{{label}}</h3>{{value}}。</article>
 </div>
 <footer v-if="guide.geo">地理标志　<a :href="guide.geo" target="_blank" rel="noopener">保护要求转载 ↗</a>　<a href="https://www.cnipa.gov.cn/" target="_blank" rel="noopener">国家知识产权局 ↗</a><br>可按“{{product.name}}”核查公告。收录保护要求不代表具体商家获准用标。</footer>
</section>
</template>
<style scoped>
.notebook{border-block:1px solid #d7d6c8;padding:28px 0;margin:30px 0;line-height:1.85;color:#243f32}
.top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.top a{border:1px solid #adc1af;padding:6px 14px;border-radius:30px;font-size:14px}
h2,h3{font-family:STSong,"Songti SC",serif;margin:4px 0 8px}h2{font-size:clamp(24px,3vw,36px)}h3{font-size:21px}
small,footer{font-size:13px;color:#685a45}
.photos,.notes{display:grid;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;gap:10px;margin:16px 0 4px}
button{color:inherit;font:inherit;cursor:pointer;padding:0;border:0;background:none}
.photos button{position:relative;overflow:hidden;border-radius:12px;aspect-ratio:1.45}
.photos img{width:100%;height:100%;object-fit:cover;transition:transform .35s}
.photos button:hover img{transform:scale(1.045)}
.photos span{position:absolute;left:7px;bottom:7px;color:white;background:#152f25a6;padding:1px 7px;border-radius:5px;font-size:12px}
article{background:#f0eee3;border-radius:12px;padding:20px}article small{color:#90562b}
footer{margin-top:20px}a{text-decoration:underline;text-underline-offset:4px}
dialog{margin:auto;background:#162d24;border:none;border-radius:16px;color:white;width:min(940px,95vw);padding:18px;overflow-wrap:anywhere}
dialog::backdrop{background:#101d17cc}dialog img{display:block;max-width:100%;max-height:65vh;margin:16px auto}dialog p{font-size:13px}dialog a{color:#f4d39e}
@media(max-width:640px){.notes{display:block}article{margin:7px 0;padding:14px}.photos{gap:5px}.photos button{aspect-ratio:.78}.photos span{font-size:10px;left:2px;bottom:3px}}
</style>
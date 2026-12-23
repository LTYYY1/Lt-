<script setup lang="ts">
import legacy from '../data/photoCredits.json'
import albums from '../data/atlasPhotos.json'
const labels=['苹果','梨','百合属植物','马铃薯','甜瓜','杏','葡萄','洋葱','番茄','枸杞','花椒','油橄榄','枣','谷子','樱桃','辣椒','核桃','木耳属','草莓','稻米','冰酒','当归']
const credits=[...Object.entries(albums).flatMap(([group,photos])=>photos.map(s=>({name:labels[Number(group)],title:s.title,author:s.author,license:s.license,image:s.src,source:s.url,url:s.link}))),...legacy]
useHead({title:'物产影像与授权 · 中国物产'})
</script>
<template>
  <div class="page container">
    <p class="eyebrow">中国物产　 /　 摄影图录</p>
    <h1>物产影像与授权</h1>
    <p>以下照片来自维基共享资源，供辨认物产品类。照片和植物图谱经过缩放、压缩、对比度调整或展示裁切，不证明具体产地、品种或供应关系。各图沿用原许可。</p>
    <div class="gallery">
      <figure v-for="c in credits" :key="c.image">
        <img :src="c.image" :alt="c.name+'示意图'" loading="lazy">
        <figcaption>
          <h2>{{ c.name }}</h2>
          <a :href="c.source" target="_blank" rel="noopener noreferrer">{{ c.title }} ↗</a>
          <p>{{ c.author }}</p>
          <a v-if="c.url" :href="c.url" target="_blank" rel="noopener noreferrer">{{ c.license }} ↗</a>
          <span v-else>{{ c.license }}</span>
        </figcaption>
      </figure>
    </div>
  </div>
</template>
<style scoped>
figcaption{overflow-wrap:anywhere}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(315px,100%),1fr));gap:26px;margin-top:30px}
figure{margin:0}img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:12px}
h2{margin:14px 0 6px}figcaption{font-size:14px}a{color:#196043;text-decoration:underline}p{color:#47594e}
</style>

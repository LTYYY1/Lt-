<script setup lang="ts">
const props=defineProps<{categoryPath?:string;large?:boolean;productId?:string}>()
const drawing = computed(()=>({
  'ln-sy-xinnong-hanfu-apple':'apple',
  'ln-dl-apple':'apple',
  'ln-dl-nectarine':'nectarine',
  'ln-dl-wafangdian-guoguang-apple':'apple',
  'ln-dl-sea-cucumber':'seacucumber',
  'ln-dl-wafangdian-sea-cucumber':'seacucumber',
  'ln-as-xiuyan-huazimo':'nameko',
  'ln-pj-puffer':'puffer',
  'ln-cy-lingyuan-lily':'lily',
  'ln-cy-kazuo-vinegar':'vinegar',
  'ln-yk-gaizhou-apple':'apple',
  'ln-yk-gaizhou-peach':'peach',
  'ln-yk-jellyfish':'jelly',
  'ln-tl-changtu-black-pig':'pig',
  'ln-fx-zhangwu-black-bean':'blacksoy',
  'ln-pj-rice':'rice',
  'cn-wuchang-rice':'rice',
  'ln-as-nanguo-pear':'pear',
  'ln-bx-huanren-icewine':'icegrape'
} as Record<string,string>)[props.productId || ''])
const tone=computed(()=>{
  const c=props.categoryPath || ''
  if(/水产|鱼|海鲜/.test(c)) return 'sea'
  if(/粮|谷|米|豆/.test(c)) return 'gold'
  if(/果|莓/.test(c)) return 'peach'
  if(/加工|酒|肉/.test(c)) return 'clay'
  return 'jade'
})
</script>
<template>
  <div v-if="drawing" class="plate art" :class="{large}">
    <img :src="'/brand/'+drawing+'.svg'" alt="">
    <small>物产插画</small>
  </div>
  <div v-else class="plate" :class="[tone,{large}]" aria-hidden="true">
    <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
      <circle cx="284" cy="73" r="37" fill="var(--sun)" stroke="none"/>
      <path v-for="i in 28" :key="i" :transform="'translate(0 '+(i*2.7)+')'" d="M-5 80 Q42 47 108 95 T230 118 T340 96 T412 77" opacity=".34" stroke-width=".8"/>
      <path d="M-5 170Q95 103 193 147T405 116V235H-5Z" fill="var(--paper)" stroke="none"/>
      <path v-for="i in 24" :key="'r'+i" :transform="'translate(0 '+(i*4.5)+')'" d="M-5 170Q95 103 193 147T405 116" opacity=".65"/>
      <path d="M55 46q7 0 11 7q4-8 12-9m4 21q6-2 10 5q3-6 10-7" stroke-width="1.7"/>
    </svg>
    <span>{{ categoryPath?.split('·')[0] }}</span>
  </div>
</template>
<style scoped>
.plate{--paper:#dce7d7;--sun:#e39954;color:#386654;position:relative;background:var(--paper);aspect-ratio:16/9;overflow:hidden}
.sea{--paper:#d4e6eb;color:#30637a;--sun:#ebac72}
.gold{--paper:#f4e8ca;color:#886335;--sun:#e9a23c}
.peach{--paper:#f3e0cd;color:#955333;--sun:#df7552}
.clay{--paper:#e9ded6;color:#745149;--sun:#cf7b54}
svg{position:absolute;width:100%;height:100%}
span{position:absolute;top:12%;left:44%;font:600 clamp(14px,1.3vw,22px) var(--font-serif);writing-mode:vertical-rl;letter-spacing:4px}
.large{aspect-ratio:auto;align-self:stretch;min-height:220px}
.large span{font-size:26px}
.art img{width:100%;height:100%;position:absolute;object-fit:cover}
.art small{position:absolute;bottom:9px;left:10px;font-size:12px;padding:2px 8px;color:#384437;background:#fffcf1e6;border-radius:4px}
</style>

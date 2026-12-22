// Each entry pairs a seasonal title and palette with a preferred archive.
// A feature is shown only when the catalogue includes it in this term.
export const seasonArt: Record<string, [string,string,string,string,string]> = {
  立春:['春信初来','soil','#41672d','#dce9b8','ln-dd-donggang-strawberry'],
  雨水:['细雨润田','water','#216d67','#beded7','cn-fuling-zhacai'],
  惊蛰:['新芽破土','soil','#536625','#dce493','cn-xihu-longjing'],
  春分:['茶山新绿','orchard','#397042','#c5e1bc','cn-xihu-longjing'],
  清明:['一盏春茶','orchard','#2a653d','#a7d6ac','cn-xihu-longjing'],
  谷雨:['春深叶茂','sky-field','#4b641f','#d3df98','cn-xihu-longjing'],
  立夏:['初夏尝鲜','water','#126d6b','#a1dbcd','cn-qianjiang-crayfish'],
  小满:['麦浪渐起','sky-field','#6b6324','#f1e4a5','ln-dl-dalian-cherry'],
  芒种:['忙种忙收','soil','#80612a','#e6ce81','cn-zengcheng-lychee'],
  夏至:['日长果甜','orchard','#a93c35','#ffd3b7','cn-zengcheng-lychee'],
  小暑:['岭南果香','harvest','#ac4929','#ffe0ab','cn-zengcheng-lychee'],
  大暑:['水岸纳凉','water','#1b6478','#9bd7e1','ln-dd-fengcheng-blueberry'],
  立秋:['风过田畴','sky-field','#806014','#f4e3a8','ln-as-nanguo-pear'],
  处暑:['暑退果熟','orchard','#946029','#ffda91','ln-as-nanguo-pear'],
  白露:['晨露盈枝','water','#3d636e','#cadfe1','ln-as-nanguo-pear'],
  秋分:['秋收正忙','harvest','#99511d','#f7c883','cn-luochuan-apple'],
  寒露:['稻香满仓','northeast','#7a5524','#f1d197','ln-pj-rice'],
  霜降:['霜染山野','orchard','#973e27','#efc2a0','cn-luochuan-apple'],
  立冬:['入冬藏味','harvest','#864931','#ead0b9','cn-jinhua-ham'],
  小雪:['初雪新橙','winter','#9e4c23','#ffdfb5','cn-ganzhou-navel-orange'],
  大雪:['雪落北国','winter','#3d627e','#bad9ee','ln-bx-huanren-icewine'],
  冬至:['橙香正浓','winter','#a83c22','#efdaa6','cn-ganzhou-navel-orange'],
  小寒:['暖棚莓香','winter','#973344','#f2c5c6','ln-dd-donggang-strawberry'],
  大寒:['岁末冬藏','northeast','#49587b','#ccd4ec','cn-jinhua-ham']
}

export type BrandKind = 'tea' | 'water' | 'grain' | 'craft' | 'berry' | 'fruit' | 'veg' | 'land'

/** Classify by the leaf category, so the parent name 果蔬 does not mark everything as fruit or vegetable. */
export function brandKind(categoryPath: string): BrandKind {
  const leaf = categoryPath.split(/[·/]/).pop()?.trim() || categoryPath
  if (/茶/.test(leaf)) return 'tea'
  if (/水产|蟹|虾|鱼/.test(categoryPath)) return 'water'
  if (/加工|火腿|榨|酒|调味/.test(categoryPath)) return 'craft'
  if (/浆果|草莓/.test(leaf)) return 'berry'
  if (/果品|水果|瓜类/.test(leaf)) return 'fruit'
  if (/蔬菜|食用菌/.test(leaf)) return 'veg'
  if (/粮油|粳米|杂粮|薯|油料/.test(categoryPath)) return 'grain'
  return 'land'
}

export function brandMood(categoryPath: string) {
  const leaf = categoryPath.split(/[·/]/).pop()?.trim() || ''
  const kind = brandKind(categoryPath)
  if (kind === 'water') return { src: '/brand/brand-water.jpg', note: '水域的品牌画面，不是这项物产的产地实拍。' }
  if (kind === 'grain') return { src: '/brand/brand-sky-field.jpg', note: '田野的品牌画面，不是这块田的实拍。' }
  if (kind === 'tea') return { src: '/brand/brand-sky-field.jpg', note: '山地的品牌画面，不是这座茶园的实拍。' }
  if (kind === 'craft') return { src: '/brand/brand-harvest.jpg', note: '丰收的品牌画面，不是这项物产的实拍。' }
  if (kind === 'veg') return { src: '/brand/brand-soil.jpg', note: '土地的品牌画面，不是这块地的实拍。' }
  if (kind === 'berry' || (kind === 'fruit' && /果品|水果|浆果/.test(leaf))) {
    return { src: '/brand/brand-orchard.jpg', note: '果园的品牌画面，不是这项物产的产地实拍。' }
  }
  if (/瓜类/.test(leaf)) return { src: '/brand/brand-sky-field.jpg', note: '田野的品牌画面，不是这块地的实拍。' }
  return { src: '/brand/brand-sky-field.jpg', note: '开阔土地的品牌画面，不是这项物产的产地实拍。' }
}

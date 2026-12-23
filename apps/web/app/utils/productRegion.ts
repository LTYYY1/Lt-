/**
 * Wording for the administrative region attached to a product record.
 * A province/city/county on a product is an administrative reference, never a verified
 * production origin: real origins come only from published origin archives, real
 * producers only from published producer records.
 */

export type RegionWordingInput = {
  name: string
  categoryPath: string
  variety?: string | null
  provinceName: string
  cityName?: string | null
  countyName?: string | null
  sourceType: 'DEMO' | 'PUBLIC_SOURCE' | 'PRODUCER_SUBMITTED' | 'PLATFORM_VERIFIED'
}

export function regionLabel(p: Pick<RegionWordingInput, 'provinceName' | 'cityName' | 'countyName'>) {
  return [p.provinceName, p.cityName, p.countyName].filter(Boolean).join(' · ')
}

export function regionFactLabel(sourceType: RegionWordingInput['sourceType']) {
  if (sourceType === 'DEMO') return '常见关联区域'
  if (sourceType === 'PUBLIC_SOURCE') return '资料记载区域'
  return '登记所在区域'
}

export function regionSentence(p: RegionWordingInput) {
  const place = `${p.provinceName}${p.cityName || ''}${p.countyName || ''}`
  switch (p.sourceType) {
    case 'DEMO':
      return `编辑选录的区域参考是${place}，仅表示这类物产常与该行政区域关联，不是已核实的产地。`
    case 'PUBLIC_SOURCE':
      return `公开资料中与${place}相关联，这是行政区域层面的记载，不等于具体产地。`
    default:
      return `登记所在行政区域为${place}，具体产地以产地档案为准。`
  }
}

export function productIntroText(p: RegionWordingInput) {
  const parts = [`${p.name}属于「${p.categoryPath.replace(/·/g, ' / ')}」。`, regionSentence(p)]
  parts.push(p.variety ? `主要品种记载为${p.variety}。` : '具体品种仍待补充。')
  return parts.join('')
}

export const REGION_LEGEND =
  '这里的区域是行政区划层面的参考；常见产区参考、真实产地档案、具体生产者是三件不同的事，只有已发布的产地档案和生产者记录才算数。'

export function noOriginRecordText(p: Pick<RegionWordingInput, 'provinceName' | 'cityName' | 'sourceType'>) {
  const place = `${p.provinceName}${p.cityName || ''}`
  return p.sourceType === 'DEMO'
    ? `编辑选录的区域参考是${place}一带，这只是行政区域层面的参考，还没有对应的真实产地档案。`
    : `记载区域为${place}一带，这只是行政区域层面的信息，还没有对应的真实产地档案。`
}

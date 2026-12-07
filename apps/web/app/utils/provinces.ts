/** Schematic province entries for the homepage national overview.
 * Coordinates are tile-center percentages in the 800×560 SVG frame —
 * illustrative only, not official administrative boundaries.
 */
export type ProvinceStatus = 'pilot' | 'uncovered'

export type ProvinceEntry = {
  id: string
  name: string
  shortName: string
  status: ProvinceStatus
  /** CSS left/top percent within the schematic frame (tile centers) */
  x: number
  y: number
}

/** Centers derived from ChinaOverviewMap tile rects: ((x+w/2)/800)*100, ((y+h/2)/560)*100 */
export const PROVINCES: ProvinceEntry[] = [
  { id: 'heilongjiang', name: '黑龙江省', shortName: '黑龙江', status: 'uncovered', x: 82.5, y: 9.3 },
  { id: 'jilin', name: '吉林省', shortName: '吉林', status: 'uncovered', x: 79.4, y: 17.7 },
  { id: 'liaoning', name: '辽宁省', shortName: '辽宁', status: 'pilot', x: 76.4, y: 27.5 },
  { id: 'neimenggu', name: '内蒙古自治区', shortName: '内蒙古', status: 'uncovered', x: 49.4, y: 24.1 },
  { id: 'beijing', name: '北京市', shortName: '北京', status: 'uncovered', x: 66.8, y: 30.5 },
  { id: 'tianjin', name: '天津市', shortName: '天津', status: 'uncovered', x: 70.4, y: 33.0 },
  { id: 'hebei', name: '河北省', shortName: '河北', status: 'uncovered', x: 65.9, y: 39.3 },
  { id: 'shanxi', name: '山西省', shortName: '山西', status: 'uncovered', x: 58.0, y: 39.3 },
  { id: 'shandong', name: '山东省', shortName: '山东', status: 'uncovered', x: 75.0, y: 42.4 },
  { id: 'henan', name: '河南省', shortName: '河南', status: 'uncovered', x: 59.4, y: 52.2 },
  { id: 'jiangsu', name: '江苏省', shortName: '江苏', status: 'uncovered', x: 76.6, y: 52.5 },
  { id: 'anhui', name: '安徽省', shortName: '安徽', status: 'uncovered', x: 68.4, y: 53.1 },
  { id: 'shanghai', name: '上海市', shortName: '上海', status: 'uncovered', x: 82.4, y: 52.9 },
  { id: 'zhejiang', name: '浙江省', shortName: '浙江', status: 'uncovered', x: 76.6, y: 62.9 },
  { id: 'jiangxi', name: '江西省', shortName: '江西', status: 'uncovered', x: 68.4, y: 64.7 },
  { id: 'fujian', name: '福建省', shortName: '福建', status: 'uncovered', x: 75.3, y: 73.7 },
  { id: 'hubei', name: '湖北省', shortName: '湖北', status: 'uncovered', x: 59.4, y: 63.8 },
  { id: 'hunan', name: '湖南省', shortName: '湖南', status: 'uncovered', x: 59.4, y: 75.4 },
  { id: 'guangdong', name: '广东省', shortName: '广东', status: 'uncovered', x: 63.0, y: 85.5 },
  { id: 'guangxi', name: '广西壮族自治区', shortName: '广西', status: 'uncovered', x: 52.5, y: 81.7 },
  { id: 'hainan', name: '海南省', shortName: '海南', status: 'uncovered', x: 63.9, y: 94.5 },
  { id: 'sichuan', name: '四川省', shortName: '四川', status: 'uncovered', x: 40.0, y: 58.5 },
  { id: 'chongqing', name: '重庆市', shortName: '重庆', status: 'uncovered', x: 50.9, y: 58.5 },
  { id: 'guizhou', name: '贵州省', shortName: '贵州', status: 'uncovered', x: 50.9, y: 75.0 },
  { id: 'yunnan', name: '云南省', shortName: '云南', status: 'uncovered', x: 39.3, y: 75.7 },
  { id: 'xizang', name: '西藏自治区', shortName: '西藏', status: 'uncovered', x: 25.6, y: 58.0 },
  { id: 'shaanxi', name: '陕西省', shortName: '陕西', status: 'uncovered', x: 50.3, y: 39.7 },
  { id: 'gansu', name: '甘肃省', shortName: '甘肃', status: 'uncovered', x: 31.9, y: 29.5 },
  { id: 'qinghai', name: '青海省', shortName: '青海', status: 'uncovered', x: 31.8, y: 43.8 },
  { id: 'ningxia', name: '宁夏回族自治区', shortName: '宁夏', status: 'uncovered', x: 42.2, y: 36.2 },
  { id: 'xinjiang', name: '新疆维吾尔自治区', shortName: '新疆', status: 'uncovered', x: 16.9, y: 29.5 }
]

export function getProvince(id: string) {
  return PROVINCES.find((p) => p.id === id)
}

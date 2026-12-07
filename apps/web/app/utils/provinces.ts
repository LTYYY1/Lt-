/** Schematic province entries for the homepage national overview.
 * Coordinates are illustrative only — not official administrative boundaries.
 */
export type ProvinceStatus = 'pilot' | 'uncovered'

export type ProvinceEntry = {
  id: string
  name: string
  shortName: string
  status: ProvinceStatus
  /** CSS left/top percent within the schematic frame (label anchors) */
  x: number
  y: number
}

export const PROVINCES: ProvinceEntry[] = [
  { id: 'heilongjiang', name: '黑龙江省', shortName: '黑龙江', status: 'uncovered', x: 78, y: 12 },
  { id: 'jilin', name: '吉林省', shortName: '吉林', status: 'uncovered', x: 76, y: 22 },
  { id: 'liaoning', name: '辽宁省', shortName: '辽宁', status: 'pilot', x: 74, y: 30 },
  { id: 'neimenggu', name: '内蒙古自治区', shortName: '内蒙古', status: 'uncovered', x: 58, y: 22 },
  { id: 'beijing', name: '北京市', shortName: '北京', status: 'uncovered', x: 65, y: 30 },
  { id: 'tianjin', name: '天津市', shortName: '天津', status: 'uncovered', x: 70, y: 34 },
  { id: 'hebei', name: '河北省', shortName: '河北', status: 'uncovered', x: 63, y: 38 },
  { id: 'shanxi', name: '山西省', shortName: '山西', status: 'uncovered', x: 58, y: 38 },
  { id: 'shandong', name: '山东省', shortName: '山东', status: 'uncovered', x: 68, y: 42 },
  { id: 'henan', name: '河南省', shortName: '河南', status: 'uncovered', x: 58, y: 46 },
  { id: 'jiangsu', name: '江苏省', shortName: '江苏', status: 'uncovered', x: 70, y: 50 },
  { id: 'anhui', name: '安徽省', shortName: '安徽', status: 'uncovered', x: 66, y: 52 },
  { id: 'shanghai', name: '上海市', shortName: '上海', status: 'uncovered', x: 74, y: 54 },
  { id: 'zhejiang', name: '浙江省', shortName: '浙江', status: 'uncovered', x: 70, y: 58 },
  { id: 'jiangxi', name: '江西省', shortName: '江西', status: 'uncovered', x: 64, y: 62 },
  { id: 'fujian', name: '福建省', shortName: '福建', status: 'uncovered', x: 68, y: 66 },
  { id: 'hubei', name: '湖北省', shortName: '湖北', status: 'uncovered', x: 56, y: 54 },
  { id: 'hunan', name: '湖南省', shortName: '湖南', status: 'uncovered', x: 56, y: 62 },
  { id: 'guangdong', name: '广东省', shortName: '广东', status: 'uncovered', x: 60, y: 74 },
  { id: 'guangxi', name: '广西壮族自治区', shortName: '广西', status: 'uncovered', x: 50, y: 74 },
  { id: 'hainan', name: '海南省', shortName: '海南', status: 'uncovered', x: 54, y: 88 },
  { id: 'sichuan', name: '四川省', shortName: '四川', status: 'uncovered', x: 40, y: 56 },
  { id: 'chongqing', name: '重庆市', shortName: '重庆', status: 'uncovered', x: 48, y: 56 },
  { id: 'guizhou', name: '贵州省', shortName: '贵州', status: 'uncovered', x: 48, y: 66 },
  { id: 'yunnan', name: '云南省', shortName: '云南', status: 'uncovered', x: 38, y: 72 },
  { id: 'xizang', name: '西藏自治区', shortName: '西藏', status: 'uncovered', x: 22, y: 58 },
  { id: 'shaanxi', name: '陕西省', shortName: '陕西', status: 'uncovered', x: 52, y: 46 },
  { id: 'gansu', name: '甘肃省', shortName: '甘肃', status: 'uncovered', x: 42, y: 40 },
  { id: 'qinghai', name: '青海省', shortName: '青海', status: 'uncovered', x: 32, y: 46 },
  { id: 'ningxia', name: '宁夏回族自治区', shortName: '宁夏', status: 'uncovered', x: 48, y: 38 },
  { id: 'xinjiang', name: '新疆维吾尔自治区', shortName: '新疆', status: 'uncovered', x: 16, y: 28 }
]

export function getProvince(id: string) {
  return PROVINCES.find((p) => p.id === id)
}

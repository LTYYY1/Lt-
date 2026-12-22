import type { DistrictBoundary } from './MapDataService'

type Point = { lng:number; lat:number }
type District = {
  adcode:string; name:string; level:string; center?:Point
  boundaries?:Point[][]; districtList?:District[]
}
function coords(p?:Point): [number,number] | null {
  return p && Number.isFinite(p.lng) && Number.isFinite(p.lat) ? [p.lng,p.lat] : null
}

// In the local demo only, reuse the already-loaded JS SDK if the server key is absent.
export function demoBoundary(adcode:string, subdistrict:number): Promise<DistrictBoundary|null> {
  const sdk = window.AMap
  if (!sdk?.plugin || !/^\d{6}$/.test(adcode)) return Promise.resolve(null)
  return new Promise(resolve=>{
    const timer = setTimeout(()=>resolve(null),8000)
    function finish(result:DistrictBoundary|null) {
      clearTimeout(timer)
      resolve(result)
    }
    try {
      sdk.plugin('AMap.DistrictSearch',()=>{
        try {
          const level = adcode.endsWith('0000')?'province':adcode.endsWith('00')?'city':'district'
          const search = new sdk.DistrictSearch({ level, subdistrict, extensions:'all' })
          search.search(adcode,(status:string, result:{districtList?:District[]})=>{
            const d = result?.districtList?.find(row=>String(row.adcode)===adcode)
            if(status!=='complete' || !d) return finish(null)
            const boundaries = (d.boundaries || []).map(ring=>ring.map(coords)
              .filter((p):p is [number,number]=>p!==null)).filter(ring=>ring.length>=3)
            if(!boundaries.length) return finish(null)
            finish({ adcode, name:d.name, level:d.level, center:coords(d.center), boundaries,
              children:(d.districtList || []).map(child=>({
                adcode:String(child.adcode),name:child.name,level:child.level,center:coords(child.center)
              }))
            })
          })
        } catch { finish(null) }
      })
    } catch { finish(null) }
  })
}

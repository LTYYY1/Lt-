/**
 * Visitor-facing map copy and the AMap script URL.
 * Never include a key, security code, or secret in the sentences returned here.
 */

export function mapFallbackMessage(kind) {
  if (kind === 'missing-key') {
    return '还没有配置高德地图密钥，底图暂时打不开。可以先从下面的省份进入。'
  }
  return '高德底图没有加载成功。可以先从下面的省份进入。'
}

export function districtFallbackMessage(code) {
  if (code === 'missing-service-key') {
    return '还没有配置地图区划服务，暂时不能按边界放大到市、县。省份名单仍然可以进入。'
  }
  return '行政区边界暂时取不到。可以先从省份名单进入。'
}

/** Official async load: callback is required. A dynamic script without it often never creates window.AMap. */
export function amapScriptUrl(key, callbackName) {
  const params = new URLSearchParams({
    v: '2.0',
    key: String(key || ''),
    callback: String(callbackName || '')
  })
  return `https://webapi.amap.com/maps?${params.toString()}`
}

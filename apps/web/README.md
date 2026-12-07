# 中国物产发现平台 · 辽宁试点（Nuxt）

## Setup

```bash
pnpm install
cp .env.example .env
# 填入 AMAP_WEB_KEY=...（推荐）或 NUXT_PUBLIC_AMAP_KEY=...
# 勿提交 .env / 真实 Key
```

## Dev

```bash
NUXT_TELEMETRY_DISABLED=1 pnpm run dev
# http://127.0.0.1:3000
```

无 Key 时首页地图区显示明确缺 Key 空态；有 Key 时加载高德 `DistrictLayer.Country` 省级图层。

## Map env

| Variable | Role |
| --- | --- |
| `AMAP_WEB_KEY` | **推荐**：Cursor secrets / 服务端 `process.env` |
| `AMAP_SECURITY_CODE` | 可选安全密钥 |
| `MAP_MODE` | `DEMO`（默认）或 `PRODUCTION` |
| `NUXT_PUBLIC_AMAP_KEY` | 本地 Nuxt 惯例别名 |
| `NUXT_PUBLIC_AMAP_SECURITY_CODE` | 本地安全密钥别名 |
| `NUXT_PUBLIC_MAP_MODE` | 本地模式别名 |

### Config read chain (`GET /api/map-config`)

1. `process.env.AMAP_WEB_KEY` → `runtimeConfig.amapWebKey` → `process.env.NUXT_PUBLIC_AMAP_KEY` → `runtimeConfig.public.amapKey`
2. Same pattern for security code (`AMAP_SECURITY_CODE` …)
3. Mode: `MAP_MODE` → `runtimeConfig.mapMode` → `NUXT_PUBLIC_MAP_MODE` → `runtimeConfig.public.mapMode` → `DEMO`

`nuxt.config` seeds private `amapWebKey` / `amapSecurityCode` / `mapMode` from the plain env names at config load. Client never hardcodes a Key; it only consumes `/api/map-config`.

### Run check

```bash
cd apps/web
AMAP_WEB_KEY=your-key MAP_MODE=DEMO NUXT_TELEMETRY_DISABLED=1 pnpm run dev
curl -s http://127.0.0.1:3000/api/map-config
# expect: "hasKey": true  (and amapKey present; do not commit real values)
```

Without Key → `"hasKey": false`.

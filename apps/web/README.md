# 中国物产发现平台 · 辽宁试点（Nuxt）

## Setup

```bash
pnpm install
cp .env.example .env
# 填入 AMAP_WEB_KEY 或 NUXT_PUBLIC_AMAP_KEY（勿提交 .env）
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
| `AMAP_WEB_KEY` | 推荐：Cursor secrets / 服务端运行时 |
| `NUXT_PUBLIC_AMAP_KEY` | 本地 Nuxt 惯例别名 |
| `AMAP_SECURITY_CODE` | 可选安全密钥 |
| `MAP_MODE` | `DEMO`（默认）或 `PRODUCTION` |

客户端通过 `GET /api/map-config` 读取 Key（因平台禁止绑定 `NUXT_PUBLIC_*` 密钥名）。

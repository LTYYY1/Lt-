# 中国物产发现平台 · 辽宁试点（Nuxt）

## Phase 2 · 特色物产

- 书面模型：[`docs/specialty-product-model.md`](./docs/specialty-product-model.md)
- 验收：[`docs/specialty-product-acceptance.md`](./docs/specialty-product-acceptance.md)
- 类型：`app/types/specialtyProduct.ts`（`sourceType` / `recordStatus` / `dataMode` 三维独立；`media[]` / `originIds` / `producerIds` 全国可扩展）
- 品类体系：`app/data/liaoning-categories.json`
- 种子（辽宁 DEMO；`producerIds`/`originIds`/`media` 本阶段为空）：`app/data/liaoning-catalog-seed.json`
- 按 adcode 过滤：`app/services/product/ProductCatalogService.ts`（经 `MapDataService.listProductsForSelection`）
- 关系规则：详情生产者只读 `producerIds`；产地只读 `originIds`；禁止 seed 反查自动关联

## Setup

```bash
pnpm install
cp .env.example .env
# 填入 AMAP_WEB_KEY=...（JS 底图）与 AMAP_WEB_SERVICE_KEY=...（区划 Web 服务）
# 勿提交 .env / 真实 Key
```

## Dev

```bash
NUXT_TELEMETRY_DISABLED=1 pnpm run dev
# http://127.0.0.1:3000
```

无 JS Key 时底图显示缺 Key 空态；有 JS Key 无 Web Service Key 时底图可加载，但省→市下钻适配会诚实失败。

## Map env

| Variable | Role | Browser? |
| --- | --- | --- |
| `AMAP_WEB_KEY` | JS API 底图 / DistrictLayer（Cursor Secrets） | via `/api/map-config` only |
| `AMAP_SECURITY_CODE` | 可选 JS 安全密钥 | via `/api/map-config` |
| `AMAP_WEB_SERVICE_KEY` | **Web 服务**行政区域查询（私有） | **Never** |
| `NUXT_PUBLIC_AMAP_KEY` | JS Key 本地别名 | yes (Nuxt public) |
| `MAP_MODE` / `NUXT_PUBLIC_MAP_MODE` | `DEMO` \| `PRODUCTION` | public mode badge |

### Config read chain

**JS Key (`/api/map-config`):**  
`AMAP_WEB_KEY` → `runtimeConfig.amapWebKey` → `NUXT_PUBLIC_AMAP_KEY` → `runtimeConfig.public.amapKey`

**Web Service Key (server only):**  
`process.env.AMAP_WEB_SERVICE_KEY` → `runtimeConfig.amapWebServiceKey`  
→ used only inside `GET /api/map/district` when calling `restapi.amap.com`.  
Never on `runtimeConfig.public`, never in `/api/map-config`, never in district JSON.

### District drill

Client `MapDataService.fetchDistrict` → `GET /api/map/district` → official district API.  
`AdministrativeLayer` fits with returned boundaries; **no** browser `AMap.DistrictSearch` / `restapi.amap.com`.

### Run check (no secrets in output logs)

```bash
# JS key presence (value itself is returned for AMap JS — treat carefully locally)
curl -s http://127.0.0.1:3000/api/map-config | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d); console.log({hasKey:j.hasKey,hasServiceKeyField:'amapWebServiceKey' in j})})"

# District proxy without printing key
curl -s 'http://127.0.0.1:3000/api/map/district?keywords=210000&subdistrict=0&extensions=all' \
  | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d); console.log({ok:j.ok,code:j.code||null,hasKeyField:JSON.stringify(j).includes('amapWebServiceKey')||/\"key\"\s*:/.test(JSON.stringify(j))})})"
```

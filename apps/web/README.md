# 中国物产发现平台 · 辽宁试点（Nuxt）

V2.0.1 的运行、架构和备份以仓库根目录的 `README.md`、`ARCHITECTURE.md`、`BACKUP-RESTORE.md` 为准。下面保留产地档案阶段的说明。

## Phase 2 · 特色物产

- 书面模型：[`docs/specialty-product-model.md`](./docs/specialty-product-model.md)
- 验收：[`docs/specialty-product-acceptance.md`](./docs/specialty-product-acceptance.md)
- 类型：`app/types/specialtyProduct.ts`（三维独立；独立 `MediaRecord`+`MediaLink`；`originIds`/`producerIds`）
- 媒体种子：`app/data/media-seed.json`（空）；产地预留：`app/data/origins-seed.json`（空）
- 品类：`app/data/liaoning-categories.json`
- 物产种子（辽宁 DEMO）：`app/data/liaoning-catalog-seed.json`
- 过滤：adcode（`ProductCatalogService` / `MapDataService.listProductsForSelection`）
- 市级目录：`/chandi/{cityAdcode}`（旧 slug 301）
- 关系：详情业务链物产→产地→生产者；禁止 seed 反查

## Phase 3 · 产地档案

消费者路径：`/chandi/origin`、`/chandi/origin/{id}`。市级目录仍是 `/chandi/{六位 adcode}`。

维护入口：`/weihu/chandi`。可新增和编辑产地（类型、行政区、位置和位置精度、来源依据、发布状态）、维护区域归属、建立/编辑/解除物产关联、管理媒体。不是生产者入驻。本地未配置口令时使用 `dev-origin-maintain`。

### 数据存在哪里

本仓库用 `cursor-cloud publish-app` 发布。目标环境是无持久磁盘的应用容器（`*.apps.grok.bot` 一类）。容器里的 SQLite 或上传目录在重新部署时会丢掉，所以不作为正式存储。

`apps/web/cursor-app.json` 声明 `database: postgres`。发布时平台创建应用自己的 Postgres，并注入 `DATABASE_URL`。产地、区域归属、物产生产关联、上传媒体的字节都在这个库里。构建会执行 `node scripts/migrate.mjs`。

| 环境 | 存储 | 重启进程 | 重新部署 |
| --- | --- | --- | --- |
| 已发布（有 `DATABASE_URL`） | 平台 Postgres，媒体为库内 bytea | 保留 | 保留 |
| 本地 / 当前代理机（没有 `DATABASE_URL`） | `apps/web/.data/pglite` 文件库，媒体同样在库内 | 保留 | 不保留；正式环境不走这条路径 |

演示数据在 `app/data/origins-demo.json`，首次建库导入，来源和数据模式都是 DEMO，名称标明「演示样例」。物产种子里的 `originIds` 只会被迁移成草稿关联，不会直接出现在消费者页面，也不能再当作写入入口。

### 怎么验证

```bash
cd apps/web
pnpm test
# 另备一个 Postgres 后：
DATABASE_URL='postgres://…' node --test --test-name-pattern 'postgres keeps' tests/origin-archive.test.mjs
pnpm dev
```

维护界面保存后刷新仍在；停掉 `pnpm dev` 再启动，记录仍在。把 `DATABASE_URL` 指到独立 Postgres 时，删掉本地 `.data` 并新开连接，产地、归属、物产关联和媒体字节仍能读出。本次不发布生产库。

## V2 · 账号、生产者工作台、运营后台

说明：[`docs/v2-platform.md`](./docs/v2-platform.md)。迁移：`migrations/003_v2_platform.sql`、`004_v2_integrity.sql`、`005_offering_product_retarget.sql`。

本地没有 `DATABASE_URL` 时，业务表在 `.data/pglite`，新上传的图片和视频在 `.data/media`，不写入数据库大字段。这不是生产库。没有短信服务，手机号不会被标成已验证。

```bash
pnpm test
pnpm dev
# http://127.0.0.1:3000
```

消费者登录在 `/denglu`。生产者工作台在 `/gongzuo`。运营后台在 `/yunying`。第一个运营账号要先在服务器环境配置 `PLATFORM_BOOTSTRAP_TOKEN`，再从 `/yunying/chushi` 提交同一次授权。成功后该接口永久关闭。不要把这个值写进仓库。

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
`AdministrativeLayer` fits with returned boundaries; production uses only the server proxy. On localhost or 127.0.0.1 in DEMO mode, a missing Web Service key enables a fallback through the official JS SDK DistrictSearch plugin. The Web Service key always stays on the server.

### Run check (no secrets in output logs)

```bash
# JS key presence (value itself is returned for AMap JS — treat carefully locally)
curl -s http://127.0.0.1:3000/api/map-config | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d); console.log({hasKey:j.hasKey,hasServiceKeyField:'amapWebServiceKey' in j})})"

# District proxy without printing key
curl -s 'http://127.0.0.1:3000/api/map/district?keywords=210000&subdistrict=0&extensions=all' \
  | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d); console.log({ok:j.ok,code:j.code||null,hasKeyField:JSON.stringify(j).includes('amapWebServiceKey')||/\"key\"\s*:/.test(JSON.stringify(j))})})"
```

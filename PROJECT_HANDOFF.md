# 中国物产发现平台 · 长期续接档案

这份档案给**完全没有聊天记忆的新 Agent**。它记录已经锁定的产品决策、已经完成的阶段，以及仓库里的工程事实。它不是第四阶段的开工单。

写这份档案时的代码基线曾经是试点开发分支 `cursor/liaoning-discovery-publish-b453` 的第三阶段提交 `7dabb8ce951be8553b4f2f18483017a2c9a45f69`。2026-12-14，同一条试点分支先到第四阶段合并提交 `936f2d535cb8fb7d00590320a91d56e2370fadbe`，随后 PR #6 的 merge commit `04e93f9bc5042b986f2b5e91063426228382b0c4` 成为开 V2 时的试点 HEAD。更细的 SHA 和未验证事项见 [`PROJECT_STATUS.md`](./PROJECT_STATUS.md)。

若本文与代码不一致，以试点分支上的代码和提交为准，并在后续说明里注出差异。不要为了“对齐文档”去改业务代码。

## 启动指令

下面这一段可以原样复制给一个全新的 Agent。

```text
你正在接续「中国物产发现平台」（GitHub 主仓库 https://github.com/LTYYY1/Lt-）。你没有之前的聊天记忆。先恢复上下文，不要开始写代码。

1. 先读取项目根目录的 README.md、PROJECT_HANDOFF.md、PROJECT_STATUS.md。
2. 再读取第一至第三阶段的验收和设计文档：
   - apps/web/README.md
   - apps/web/docs/specialty-product-model.md
   - apps/web/docs/specialty-product-acceptance.md
   - apps/web/docs/specialty-product-copy-handoff.md
   - apps/web/docs/phase3-final-acceptance.md
3. 检查 GitHub 当前分支、开放 PR 和最新提交。工作基线是试点分支 cursor/liaoning-discovery-publish-b453，不是正式 main。正式 main 的提交是 eb411349b2ffa4405f3214cb82d168e4106a7264，不要改它。
4. 恢复已经确定的产品原则和数据模型。长期品牌是「中国物产」，「辽宁发现」只是试点区域标签。行政区划不等于真实产地。产地是否存在、基地是否归属于某区域型产地、产地实际生产什么，是三个独立事实，不能相互自动推导。sourceType、recordStatus、dataMode 是三个独立维度。DEMO、公开资料、生产者提交、平台核验必须严格区分。
5. 不重复开发已经完成的第一、第二、第三阶段。第三阶段的核心功能与最终验收已经完成，并已合并到试点分支，按已完成阶段处理。
6. 不擅自修改正式 main，不碰负责人本机未提交工作区（C:\Users\GS11DZ02618\Projects\中国物产发现平台），不发布、不改动生产环境 https://liaoning-wuchan.apps.grok.bot，不删除任何分支、PR 或历史。GitLab https://gitlab.com/group7193150/lt 保留作备份，不要删。
7. 文档里不要写入维护口令、本地 fallback 口令、高德 Key、DATABASE_URL 的值，或 /api/map-config 的实际 payload。只指向环境变量名和 README 里的本地说明。
8. 真实高德底图下钻、生产 Postgres、重新部署后数据保留，都还是后续环境验证事项。不要把它们写成已经通过。
9. 在充分恢复上下文之后，再向负责人汇报当前项目状态。汇报完成前不要开始第四阶段，不要重构，不要改代码逻辑、测试或数据种子。
```

## 1. 产品整体设计

长期品牌是「中国物产」。首页与页眉上的「中国物产发现平台」是这个品牌；「辽宁发现」/「辽宁试点」只是当前试点区域标签。页眉品牌字是「中国物产」，旁边的芯片是「辽宁试点」。

这个产品不是黄页，不是静态百科，不是农产品名录，也不是传统农产品商城或政府 GIS 大屏。

地图是入口，物产是内容，产地是连接，生产者是核心。

完整链条是一条线：

地区发现 → 时令物产吸引 → 物产了解 → 真实产地探索 → 生产者认识 → 生产过程了解 → 供应与消费连接。

更长期的链条是：

地区 → 物产 → 真实产地 → 真实生产者 → 生产过程记录 → 消费者了解与连接 → 真实供应与消费转化。

一句话：时令和专题吸引流量，地图和物产承载发现，真实产地和生产者建立信任，生产记录形成差异化，供应与购买实现价值转化。这几件事是一条线，不是几个独立功能。

地图、特色物产档案、真实产地档案是基础设施，不是最终价值。

消费者体验要简单。页面上不要堆出内部字段名。底层数据必须严谨：缺资料就保持空态，不编造。

## 2. 第一阶段（已完成，已合并到试点分支）

第一阶段在 2026-12-07 以试点分支上的压缩合并结束。提交是 `083b853f72b0b6c17e69d4bc354f02bd9bba7581`（PR #1）。不要重做这一阶段。

已完成的能力（以当前 `apps/web` 代码为准）：

- 全国 GIS 地图，按全国、省、市、县区逐级探索。视图层级是 `country | province | city | county`。行政区展示用高德 JS API 2.0 的 DistrictLayer：全国用 `DistrictLayer.Country`，省看市，市看区县。实现见 `apps/web/app/components/map/AdministrativeLayer.ts` 与 `ChinaMap.vue`。
- 应用是 `apps/web`，Nuxt 4 + Vue 3。
- 坐标只用 GCJ-02，与高德底图一致。类型里写明不要混用 WGS84 或 BD-09。
- 区划码用 `exactAdcode`：必须已经是完整六位，禁止把 `211`、`2101` 这类不完整数字右补零成另一个区划。不完整路由返回 404。见 `apps/web/app/utils/adcode.ts`。
- 辽宁省 adcode 是 `210000`（`LIAONING_ADCODE`）。省级骨架有 31 个省级条目，只有辽宁的 `coverage` 是 `pilot`，其余是 `uncovered`。
- `MAP_MODE` 取 `DEMO` 或 `PRODUCTION`。这是地图运行模式。它和每条记录自己的 `dataMode` 不是同一个字段，不能互相推导。
- 高德 Key 只走环境变量，浏览器需要的 JS Key 只经过 `/api/map-config`。变量名见下文「环境变量」。不要在档案、日志或 PR 里写下 Key 的值，也不要贴 `/api/map-config` 的实际 payload。

路由（第一阶段定下、后来没有改掉的语义）：

- `/chandi/{adcode}` 是**市级行政区物产目录**，不是真实产地。旧的城市 slug（例如 `/chandi/panjin`）301 到六位 adcode（盘锦是 `211100`）。
- 第三阶段起，真实产地用 `/chandi/origin` 与 `/chandi/origin/{id}`。不要把市级目录路由改成产地页。

空状态与诚实规则（代码和阶段文档里已经有的，不要另编一套）：

- 没有 JS Key 时，底图显示缺 Key 空态。有 JS Key、没有 Web 服务 Key 时，底图可以加载，但省到市的边界适配会诚实失败。Web 服务 Key 只在服务端调用 `GET /api/map/district` 时使用，不进浏览器，不进 `/api/map-config`，不进区划 JSON。浏览器不直接调用 `AMap.DistrictSearch` 或 `restapi.amap.com`。
- 非辽宁的省域是诚实空态。首页文案写明：辽宁试点已覆盖，其余省域不作虚假的全国繁荣。
- 地图和物产筛选以 adcode 为准。区县没有匹配条目时保持空，不用上级城市的物产顶上。
- 第三阶段验收时，本环境没有高德 Key，`/api/map-config` 的 `hasKey` 为 false，**没有**在真实底图上点击省、市、区县。行政区路由用 HTTP 核对过（例如 `/chandi/211` 为 404，`/chandi/panjin` 301 到 `/chandi/211100`）。真实底图下钻仍是未验证事项。

## 3. 第二阶段（已完成，已合并）

第二阶段锁定的产品链是：特色物产 → 真实产地 → 真实生产者。压缩合并提交是 `9a373b8de000b5399c21c26a354dfa88a61e1e31`（PR #2）。书面模型在 `apps/web/docs/specialty-product-model.md`，验收步骤在 `apps/web/docs/specialty-product-acceptance.md`，消费者文案交接在 `apps/web/docs/specialty-product-copy-handoff.md`。类型在 `apps/web/app/types/specialtyProduct.ts`。

### 三个独立维度

`sourceType`、`recordStatus`、`dataMode` 是三个独立维度。任何一个都不能代替或推导另外两个。

| 维度 | 字段 | 取值（代码常量） | 消费者可见标签 |
| --- | --- | --- | --- |
| 来源 | `sourceType` | `DEMO`、`PUBLIC_SOURCE`、`PRODUCER_SUBMITTED`、`PLATFORM_VERIFIED` | 来源 · DEMO / 公开整理 / 生产者提交 / 平台已核验 |
| 发布状态 | `recordStatus` | `draft`、`published`、`archived` | 状态 · 草稿 / 已发布 / 已归档 |
| 数据模式 | `dataMode` | `DEMO`、`PRODUCTION` | 模式 · DEMO / PRODUCTION |

DEMO、公开资料、生产者提交、平台核验必须严格区分。`sourceType=DEMO` 不等于已发布，也不等于 `dataMode`。媒体自己还有 `sourceType` 和 `reviewStatus`，与物产的三维独立。

### 物产档案、分类与关联（当前实现）

- 物产类型是 `SpecialtyProduct`。筛选主键是 `provinceAdcode` / `cityAdcode` / `countyAdcode`。名称和 slug 只用于展示，或解析后立刻落到 adcode。不提供以城市名为运营取数入口的 API。
- 辽宁 DEMO 种子：`apps/web/app/data/liaoning-catalog-seed.json`。`meta.totalProducts` 为 59，14 个地级市都有条数（沈阳 7、大连 10、鞍山 2、本溪 4、丹东 4、辽阳 2、盘锦 4、朝阳 9、葫芦岛 1、锦州 1、营口 6、铁岭 3、抚顺 1、阜新 5）。运行时代码从 `apps/web/app/data` 读取。
- 条目优先来自辽宁省农产品区域公用品牌名单等公开目录（种子 `meta.primaryCatalogSource` 有标题、链接、发布方和日期）。不编造官方统计。种子默认 `sourceType` 与 `dataMode` 都是 `DEMO`。物产种子的 `recordStatus` 仍是 `draft`。
- 品类在 `apps/web/app/data/liaoning-categories.json`。品类是物产属性，不是独立站点目录。树可按 `parentId` 扩展。地图筛选组目前有果蔬、水产品、粮油、地方加工。
- 关联只认显式 ID。物产上的 `originIds`、`producerIds` 是显式槽位。空产地槽位走「待补充」一类空态，空生产者槽位走「暂无关联生产者」/「生产者介绍待补充」。禁止用市级目录、其他区县物产，或 `producers-seed` 反查来填满。
- 生产者种子 `apps/web/app/data/liaoning-producers-seed.json` 有 12 条，`meta` 写明全部是样例或公开线索，不是平台已核验入驻。`producers[].products[]` 是遗留字段，列表和详情都不得用它做运营关联。生产者详情上的「相关物产」只反向扫描物产的 `producerIds`。
- 详情页是连接入口：认识物产 → 了解产地 → 走近生产者。消费者文案交接的原则是：只从已有字段和已收录公开备注组织介绍；缺料处诚实空态；不编造荣誉、产量、认证或入驻事实。页面不再渲染种子里的 `honestyRules` 原文（那些内部词留在研发种子里）。
- 季节是参考。`seasonStatus` 为 `sourced | estimated | unknown`。季节信息不等于实时上市，也不等于有货。

### 媒体

影像不是嵌在物产上的 `media[]`。

- `MediaRecord`：独立媒体。字段含 `mediaId`、`mediaType`（image / video / audio / other）、`mediaUrl`、媒体自己的 `sourceType`、`sourceUrl`、`capturedAt`、`reviewStatus`（draft / pending_review / approved / rejected / archived）、以及 `isFieldCapture`。
- `MediaLink`：把同一条媒体挂到 `product`、`origin`、`producer` 或 `production_record`。物产关联时 `entityId` 就是 product id。
- 物产媒体种子 `apps/web/app/data/media-seed.json` 的 `media` 与 `links` 都是空的。第二阶段没有后台上传。官方 DEMO 没有实拍时，卡片和详情都是占位，禁止用库存图冒充。
- 产品规则：只有实地实拍且审核通过的影像才能标为「产地实拍」。
- 物产卡片和物产详情共用 `qualifiesAsFieldCapture`：`isFieldCapture && mediaUrl`，并且要经过 MediaLink。
- 产地消费者页更严：`splitConsumerMedia` 先丢掉 `reviewStatus !== 'approved'` 的媒体；已通过、且 `isFieldCapture`、且有地址的，才标为实拍；其余已通过媒体标明「不是产地实拍」。自动化测试名是 `only approved field-capture media is presented as 实拍`。

第三阶段把产地媒体落到数据库，见下一节。物产种子侧的 `media-seed.json` 仍然是空的。

## 4. 第三阶段（已完成，已合并，不要重新开发）

第三阶段是真实产地档案。核心功能与最终验收已经完成，并已压缩合并进试点分支（PR #3，试点 HEAD `7dabb8ce951be8553b4f2f18483017a2c9a45f69`）。来源工作分支 `cursor/phase3-origin-archive-528a` 仍停在 `edaf2462f5705fa9417aec88821004909fc3d9e4`，保留，不要删。

`apps/web/docs/phase3-final-acceptance.md` 文首仍写着「PR #3 未合并、未发布、未改 main」。那是**验收当时**的状态。当前 git 事实是：已经合并到试点分支，正式 main 仍然没动，生产也没有因那次合并而重新发布。不要回去重开第三阶段，也不要为了改文首去改写那份验收报告。

### 产地档案

产地不是行政区划。县、市的 adcode 只是筛选和挂靠信息。没有档案的区域就是空的，不造假产地。

两种类型都是独立档案：

- `region`：区域型产地
- `site`：具体基地型产地（种植基地、农场等）

种子里只有两条演示档案，都在 `apps/web/app/data/origins-demo.json`：

- 「演示样例 · 盘锦稻区」（`demo-pj-rice-region`，区域型）
- 「演示样例 · 盘锦基地」（`demo-pj-site`，具体基地）

名称、坐标、环境和关联都是样例。导入时来源和数据模式都是 DEMO，不得把影像标为实拍。`apps/web/app/data/origins-seed.json` 仍是第二阶段留下的空预留。

「界面验收基地」和「核对用基地」只出现在验收说明和验收机的本地 pglite 里，不在 `origins-demo.json` 或其他已提交的数据文件中。不要把它们写进种子，也不要当成仓库数据。

### 三个独立事实

这三件事各自有依据、来源与核验，不能相互自动推导：

1. 产地是否存在（`OriginRecord`，表 `origins`）。
2. 基地是否归属于某区域型产地（`OriginRegionMembership`，表 `origin_region_memberships`）。
3. 产地实际生产什么（`ProductOriginRelation`，表 `product_origin_relations`）。

`ProductOriginRelation` 是「这个产地生产这个物产」的**唯一真实来源**。行政区、名称相似、区域归属，都不暗示生产关系。归属关系不复制物产。解除其中一条事实，不得删掉或抄写另外两条。

物产上的 `originIds` 只是遗留读投影。迁移会把旧 id 变成草稿关联，消费者列表不直接采用。客户端写入不得再把 `originIds` 当写入入口。已经解除的迁移关联记在 `legacy_origin_id_dismissals`（迁移 `002`），避免重启后又写回去。

物产种子的发布状态仍是草稿。产地关联可以单独已发布。页面上可能同时看到两种状态。这是两套记录，不是自动推导。

### 维护端与口令

维护页是 `/weihu/chandi`。它可以新增和编辑产地（类型、行政区、位置和位置精度、来源依据、发布状态），维护区域归属，建立、编辑、解除物产关联，管理媒体。它不是生产者入驻。

全部 `/api/maintain/*` 都在服务端调用 `assertMaintainToken`，请求头是 `x-origin-maintain-token`。隐藏入口不能代替这个校验。正式环境没有配置 `ORIGIN_MAINTAIN_TOKEN` 时，这些接口一律 401。

口令的值不要写进本档案、PR、日志或提交。本地未配置时怎么做，只看 `apps/web/README.md` 和 `apps/web/.env.example`，不要把那里的本地说明抄成一份新的口令。

### 持久化

发布目标是 `cursor-cloud publish-app`。应用容器没有可依赖的持久磁盘，容器里的 SQLite 或上传目录不能当正式存储。

`apps/web/cursor-app.json` 声明 `database: postgres`。发布时平台创建应用自己的 Postgres，并注入环境变量 `DATABASE_URL`。不要把连接串写进仓库或档案。

| 环境 | 存储 | 进程重启 | 重新部署 |
| --- | --- | --- | --- |
| 已发布，且进程有 `DATABASE_URL` | 平台 Postgres。媒体字节在 `media_blobs.bytes` | 设计上保留 | 设计上保留。生产上尚未验证 |
| 本地或当前代理机，没有 `DATABASE_URL` | `apps/web/.data/pglite` 文件库，媒体同样在库内 | 保留 | 不保留。这不是正式路径 |

迁移文件：

- `apps/web/migrations/001_origin_archive.sql`：`origins`、`product_origin_relations`、`origin_region_memberships`、`media_records`、`media_blobs`、`media_links`、`archive_meta`
- `apps/web/migrations/002_legacy_origin_dismissals.sql`：`legacy_origin_id_dismissals`

`pnpm build` 会在 `nuxt build` 之后执行 `node scripts/migrate.mjs`。没有 `DATABASE_URL` 时，该脚本跳过；本地库在进程启动时应用同一批 SQL。演示数据在首次建库时导入，并用 `archive_meta.demo_seed_imported` 记住，避免重复导入。

启动失败会关掉已经打开的库，下次请求可以重新打开（`runArchiveStartup`）。不要把「关掉失败连接」理解成新功能。

### 验收结论（保持原文等级，不要升格）

来源：`apps/web/docs/phase3-final-acceptance.md`。核对时间 2026-12-07。验收时的运行地址是本机 `http://127.0.0.1:3001`。

| 项 | 结果 |
| --- | --- |
| 全流程贯通 | 部分通过 |
| 数据关系正确性 | 通过 |
| 管理端完整性 | 通过 |
| 数据持久化 | 部分通过 |
| 数据真实性与隔离 | 通过 |
| 回归 | 部分通过 |

「部分通过」的原因要保留：

- 全流程：底图没有 Key，没有在真实底图上点击下钻。等价路径走过首页已发布产地、盘锦市级目录、物产详情、产地详情。
- 持久化：本机文件库与本机 Postgres 用例有通过记录。生产 Postgres 没有验证，当时也没有发布。
- 回归：`pnpm test` 在验收机上有通过记录（产地用例、field-capture、exact-adcode）。没有 Key，所以没有在真实底图上再点省 → 市 → 区县。

本机测试曾通过，指的是验收文档里的那次记录。写本档案时没有重跑 `pnpm test`，不要把「写档案的这一次」说成测试已通过。

合并前追加的小修复已经在试点 HEAD 里，没有加功能：启动失败关闭已打开的库；换物产时不串上一条的产地；缺失物产用页内提示，再打开正常物产时错误会消失。验收文档还记录了随后的最小修复：解除过的 `originIds` 迁移不会在重启后写回；产地目录跟随地址栏筛选；从一条物产点到另一条时标题和产地关联换成当前条目；已通过的视频用视频播放。细节以验收文档和代码为准。

已知、不阻断、不属于已完成阶段必须再改的事项：上传成功后，文件选择框不自动清空，再次保存可能重复上传。

## 5. 技术与工程

### 技术栈

- 试点应用：`apps/web`，包名 `@zwf/web`，Nuxt `^4.7.1`，Vue `^3.5.46`，Vue Router 5。
- 数据库驱动：已发布用 `pg`；本地无 `DATABASE_URL` 时用 `@electric-sql/pglite`。
- 地图：高德 JS API 2.0 DistrictLayer。区划几何不在仓库里造一份假边界。
- 测试脚本（`apps/web/package.json`）：`node --test tests/origin-archive.test.mjs`，以及 `scripts/verify-field-capture.mjs`、`scripts/verify-exact-adcode.mjs`。
- 仓库没有 `.github` 工作流。合并到试点分支不会触发生产发布。

### 目录（试点分支）

```text
README.md
PROJECT_HANDOFF.md
PROJECT_STATUS.md
apps/web/
  app/                 Nuxt 应用（页面、组件、类型、种子）
  docs/                第二、第三阶段书面模型与验收
  migrations/          001、002
  scripts/             migrate.mjs 与校验脚本
  server/api/          地图、产地公开接口、维护接口
  server/origin/       档案、迁移启动、口令、SQL
  tests/               产地档案测试与媒体夹具
  cursor-app.json      只声明 database: postgres
  .env.example         变量名，没有真实 Key
```

运行中的种子在 `apps/web/app/data/`。`apps/web/data/` 是一份平行副本，里面没有 `origins-demo.json`。改种子时改 `app/data`。本次续接不清理这份副本。

### 消费者路由

| 路径 | 作用 |
| --- | --- |
| `/` | 首页。地图入口、当季参考、辽宁试点 |
| `/wuchan`、`/wuchan/{id}` | 物产库、物产详情 |
| `/jijie` | 物产日历。产季参考，待核验项不当事实 |
| `/chandi/{六位 adcode}` | 市级物产目录，不是真实产地 |
| `/chandi/origin`、`/chandi/origin/{id}` | 已发布产地目录与产地详情 |
| `/shengchanzhe`、`/shengchanzhe/{id}` | 样例 / 公开线索生产者 |
| `/laiyuan` | 信息如何标注 |
| `/weihu/chandi` | 产地维护。不在主导航里 |

主导航没有维护入口。见 `apps/web/app/components/AppHeader.vue`。

### 公开 API 与维护 API

公开：

- `GET /api/map-config`：只提供底图所需的 JS 配置。不要把响应原文写进文档。
- `GET /api/map/district`：服务端代理行政区域查询。
- `GET /api/origins`、`GET /api/origins/{id}`、`GET /api/origins/by-product/{productId}`
- `GET /api/media/{mediaId}`：仅已审核通过、且挂在已发布产地上的媒体可公开读取。

维护（每一条都校验 `x-origin-maintain-token`）：

- `GET /api/maintain/snapshot`、`GET /api/maintain/compat`
- `POST/PUT/DELETE /api/maintain/origins` 与 `/api/maintain/origins/{id}`
- `POST/PUT/DELETE /api/maintain/memberships` 与 `.../{id}`
- `POST/PUT/DELETE /api/maintain/relations` 与 `.../{id}`
- `POST /api/maintain/media`、`POST /api/maintain/media-upload`、`DELETE /api/maintain/media`

### 环境变量（只写名字）

见 `apps/web/.env.example` 与 `apps/web/README.md`。

| 变量 | 作用 |
| --- | --- |
| `AMAP_WEB_KEY` | JS API 底图 / DistrictLayer。经 `/api/map-config` 给浏览器 |
| `NUXT_PUBLIC_AMAP_KEY` | JS Key 的本地别名 |
| `AMAP_SECURITY_CODE`、`NUXT_PUBLIC_AMAP_SECURITY_CODE` | 可选 JS 安全密钥 |
| `AMAP_WEB_SERVICE_KEY` | Web 服务区划查询。只在服务端。永不进入 public 配置或 map-config |
| `MAP_MODE`、`NUXT_PUBLIC_MAP_MODE` | `DEMO` 或 `PRODUCTION` |
| `ORIGIN_MAINTAIN_TOKEN` | 产地维护口令。只在服务端。正式环境未设置则维护接口 401 |
| `DATABASE_URL` | 发布平台注入的 Postgres。本地不设置则用 pglite 文件库 |

JS Key 的读取链：`AMAP_WEB_KEY` → `runtimeConfig.amapWebKey` → `NUXT_PUBLIC_AMAP_KEY` → `runtimeConfig.public.amapKey`。

本地开发：在 `apps/web` 执行 `pnpm install`，按 `.env.example` 复制 `.env`，再 `pnpm dev`（默认 `http://127.0.0.1:3000`）。`.env` 不提交。

### 部署

发布单位是 `apps/web`，方式是 `cursor-cloud publish-app`。构建会跑迁移脚本。没有 GitHub Actions 把试点分支的合并自动发到线上。

线上站点是 https://liaoning-wuchan.apps.grok.bot 。写入本档案时**没有**重新发布。本环境没有核对线上正在运行哪一个提交。不要把「试点分支含有第三阶段」写成「生产环境已经更新」。

## 6. 正式 main、试点分支、生产环境

三件事是分开的。

- **正式 main**：`eb411349b2ffa4405f3214cb82d168e4106a7264`。提交说明是「整理项目说明，去掉合并时残留的冲突标记。」它和试点分支**没有共同祖先**。main 上是仓库根目录的另一套 Nuxt 应用（一人验证版，页面在仓库根的 `pages/`，不是 `apps/web`）。main 的 README 指向 GitLab 备份。本档案不抄录 main README 里的演示账号。不要改 main，不要把试点分支合并进 main。
- **试点开发分支**：`cursor/liaoning-discovery-publish-b453`。这是第一至第三阶段的工作基线，应用在 `apps/web`。后续规划若要做，也在这条线的后续分支上做，base 对准这条试点分支，不要对准 main。
- **生产环境**：https://liaoning-wuchan.apps.grok.bot 。本次续接不发布。合并文档 PR 到试点分支也不会因为 GitHub Actions 而发布，因为仓库里没有这类工作流。

GitHub 是主仓库：https://github.com/LTYYY1/Lt- 。GitLab https://gitlab.com/group7193150/lt 保留作备份，不要删除。本工作区的 `origin` 是 GitHub。

仍保留、不要删除的分支（2026-12-07 与 GitHub 核对一致）：

| 分支 | 提交 |
| --- | --- |
| `main` | `eb411349b2ffa4405f3214cb82d168e4106a7264` |
| `cursor/liaoning-discovery-publish-b453` | `7dabb8ce951be8553b4f2f18483017a2c9a45f69` |
| `cursor/phase3-origin-archive-528a` | `edaf2462f5705fa9417aec88821004909fc3d9e4` |
| `cursor/phase2-specialty-produce-6e9a` | `5e0bab6c78dd0638c68f45d107ce5ea86bcf1019` |
| `cursor/liaoning-map-visual-ef3b` | `9fb6f09404d096b16ef218ba2d2f9143d24a9dca` |
| `cursor/liaoning-catalog-merge-f525` | `4704bfa0abdde8373f52d7487f8bc67434ad51c8` |

## 7. 本机工作区保护

负责人本机工作区路径是：

`C:\Users\GS11DZ02618\Projects\中国物产发现平台`

那里可能有未提交改动。任何 Agent 都不要触摸、覆盖这个目录，也不要从远端强制对齐它（不要在那台机器上 `reset --hard`、`clean`，或用远端覆盖未提交文件）。云端或 GitHub 上的分支操作不能代替那份工作区。需要看未提交内容时，先问负责人。

## 8. 重要产品决策

以下决策已经锁定。后续实现必须遵守。这里按已确认的表述保留。

- 行政区划不等于真实产地。
- 产地存在、区域归属、物产生产关系是三个独立事实。
- 不能自动推导生产关系。
- 不伪造生产者、产地、实拍、供应和统计数据；不编造成熟时间、生产记录。
- DEMO、公开资料、生产者提交、平台核验必须严格区分。
- 消费者体验要简单，底层数据必须严谨。
- 不做传统农产品商城，不做政府 GIS 大屏。
- AI 可帮助整理公开资料，但不得编造真实产地、生产者或生产过程。
- 商务、支付、订单、物流、直播、复杂社群，以及完整生产者入驻平台，不在已完成阶段范围内。

补充已经落在代码里的推论，仍然服从上面的决策：

- 空区域就是空。不造假产地，不用市级目录填产地空态。
- 季节参考不等于有货，不等于生产者库存，不等于可以购买。
- 样例生产者不是已核验入驻主体。
- 维护入口不是生产者入驻。

## 9. 第四阶段（框架已合并到试点，体验仍在继续）

第四阶段的全国首页、省域、节气、专题、收藏和消费者详情，已经合并进试点分支（PR #5，`936f2d53`）。不要推倒重做。第一至第三阶段的行政区入口、物产关联规则和产地档案模型保持原样。

2026-12-14 的继续完善做了这些事：首页直接出现可阅读物产；详情把空的产地、生产者、生产过程收成一段；手机导航、产地筛选和 404 按消费者语言调整；首批 10 条（东港草莓、赣南脐橙、涪陵榨菜、金华火腿、西湖龙井、潜江小龙虾、增城荔枝、洛川苹果、五常大米、阳澄湖大闸蟹）按公开资料写成阅读档案。`/jijie` 仍是辽宁试点的月份日历，`/jieqi` 是全国节气。`/chandi/{adcode}` 仍是市级目录，不是真实产地。

这些档案的 `sourceType` 可以是公开整理，发布状态仍是草稿，数据模式仍是 DEMO。编辑整理不是平台核验。没有授权图片，没有新建产地或生产者。

在写出这句话的时候还没有做、也不要写成当时已完成的：第五阶段、生产者后台、商城、库存、真实底图下钻、生产库。2026-12-14 之后的 V2 在另一条分支上补了生产者工作台和运营后台，见下文第 11 节，不要把第 9 节的「当时还没有」改成「现在也没有」。

更早写下的后续方向仍然有效，只是其中「首页、节气、专题」已经有了第一版：

- 消费者首页、二十四节气与当下时令物产。状态要分开：即将成熟、当季上市、生产者确认有真实供应、可以联系或购买。季节不等于有货。
- 中国 31 省特色物产全景，以及物产专题（中国苹果地图、好米、春茶、山珍、海鲜、一方水土一方物产等）。全国地图继续作为入口，辽宁保持深度探索。没有数据的省继续空着。
- 生产者手机端：用手机拍照、拍视频，上传真实、连续、带时间线的生产过程，不是宣传文章。Web 继续偏向消费者发现。
- AI 公开资料采集、物产发现、产地建档与数据核验。可以整理已有公开资料。不得编造真实产地、生产者或生产过程。
- 真实供应、生产者联系与消费转化。一开始不要求完整支付系统，但要有转化入口。支付、订单、物流仍然不是把前面几个阶段重做成商城的理由。

写第 9 节时，生产者手机端、供应转化和第五阶段还没有开工。第四阶段的页面框架已经在试点分支上。V2 从试点分支当前提交继续，见第 11 节。

## 10. 新 Agent 的阅读顺序

1. 根目录 `README.md`、本文件、`PROJECT_STATUS.md`。
2. `apps/web/README.md`。
3. 第二阶段：`specialty-product-model.md`、`specialty-product-acceptance.md`、`specialty-product-copy-handoff.md`。
4. 第三阶段：`phase3-final-acceptance.md`。读的时候记住文首「未合并」已经过时，结论表仍然有效。
5. 类型与迁移：`apps/web/app/types/specialtyProduct.ts`、`apps/web/migrations/`。
6. V2：`apps/web/docs/v2-platform.md`。若当前分支还没有这份文件，说明你不在 V2 分支上，不要假定生产者工作台已经合并进试点。
7. 然后再看 GitHub 分支和 PR，向负责人汇报。汇报之前不改代码。

## 11. V2.0（已在单独分支实现，未合并，未发布）

V2 从试点分支提交 `04e93f9bc5042b986f2b5e91063426228382b0c4` 开出。PR 的合并目标是 `cursor/liaoning-discovery-publish-b453`，不是 `main`。不要自行合并，不要发布，不要改 `eb411349`。

做了同一平台上的四件事：消费者登录和真实收藏关注、生产者手机浏览器工作台、运营后台、以及和产地档案共用的 Postgres / 本地文件库。公共物产档案和生产者自己的产品资料分开。生产关系、区域归属、审核和实地核验仍然分开。经销商不能标成实际生产者。没有短信时不假装已发送。新上传的图片视频不进数据库大字段。

细节、表、接口、跑过的测试和未验证事项以 `apps/web/docs/v2-platform.md` 为准。首批 10 条档案仍是未核实的公开资料候选。生产库和高德真实底图下钻仍未验证。

随后补了两处，没有重做业务：运营初始化必须带服务器环境里的一次性授权，并且数据库里只能成功记录一次，之后接口永久关闭。生产记录、产品资料和基地之间能用复合外键卡住的错配已经卡住；公共物产目录和多态媒体仍然只靠服务端校验，并有对应测试。授权的值不在仓库里。本地文件库上的事务不会互相冲掉。消费者网站、生产者工作台和运营后台各自使用自己的导航。产品资料改挂到另一条公共物产时，它自己的生产记录会在同一笔事务里跟着改，提交时外键仍会核对。

最后一轮把消费者主导航收成五项：发现物产、物产地图、节气时令、精选专题、我的。旧的省域、产地、生产者地址仍然能打开。首页按「今天，中国哪里有好物？」排列搜索、当前节气、地图、时令精选、生产者和最近生产记录、专题。已公开生产记录的统计和消费者页面使用同一套条件，公共物产档案下架后这些记录不再计入，重新上架后再计入。

本地启动：

```bash
cd apps/web
pnpm install
pnpm dev
```

没有 `DATABASE_URL` 时使用 `apps/web/.data/pglite`。环境变量名见 `apps/web/.env.example`，不要把真实密钥写进仓库。

演示账号不预置在仓库里。本地可以这样建，密码由操作的人自己定，不要写进文档：

1. 在 `/zhuce` 注册消费者账号。
2. 再注册一个生产者账号，登录后到 `/gongzuo` 建立主体，提交审核。
3. 运营账号不能自己注册成管理员。先在服务器环境配置 `PLATFORM_BOOTSTRAP_TOKEN`，打开 `/yunying/chushi`，用请求头提交一次性授权。成功后这个入口关闭。之后用这个运营账号登录 `/yunying`，审核生产者提交的内容。

迁移文件在 `apps/web/migrations/`，按文件名顺序执行：`001_origin_archive.sql`、`002_legacy_origin_dismissals.sql`、`003_v2_platform.sql`、`004_v2_integrity.sql`、`005_offering_product_retarget.sql`。环境变量名见 `apps/web/.env.example`。

三个演示账号不预置密码，也不写进仓库。本地库里如果已经有账号，用当时注册的手机号登录。没有的话按上面三步新建：消费者、生产者、运营。生产者建好的主体、基地、产品和供应，要经运营审核后才会出现在消费者页面。

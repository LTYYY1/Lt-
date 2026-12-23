# 第三阶段最终验收核对报告

核对分支：`cursor/phase3-origin-archive-528a`（相对试点基线 `9a373b8`）  
核对时间：2026-12-07  
PR：https://github.com/LTYYY1/Lt-/pull/3（未合并、未发布、未改 `main`）  
运行地址：本机 `http://127.0.0.1:3001`（3000 上是另一进程，返回 500，未当作本次应用）

## 结论

| 项 | 结果 |
| --- | --- |
| 1. 全流程贯通 | 部分通过 |
| 2. 数据关系正确性 | 通过 |
| 3. 管理端完整性 | 通过 |
| 4. 数据持久化 | 部分通过 |
| 5. 数据真实性与隔离 | 通过 |
| 6. 回归检查 | 部分通过 |

没有发现会阻断现有范围的缺陷，因此验收当时没有改产品行为。只补了一条关系隔离自动化测试。

随后又修了审查里的 3 项，没有加功能：启动失败会关掉已经打开的数据库；换物产时不再短暂显示上一条的产地；不存在的物产用页内提示，再打开正常物产时错误会消失。`pnpm test` 覆盖前两项的判定。浏览器在不刷新的情况下从盘锦大米切到康平花生，产地区不再留下盘锦稻区；再进入不存在的编号后回到盘锦大米，页面恢复正常。录像 `/opt/cursor/artifacts/route-reuse-recheck2.webm`。

「界面验收基地」和「核对用基地」只出现在这份验收说明里，不在 `apps/web/app/data/origins-demo.json` 或其他已提交的数据文件中。它们是本机 pglite 里的操作残留，不会随 PR 进入仓库或生产数据。

验收之后，Bugbot 指出 5 个缺陷，都已做最小修复，没有加新功能：

- 数据库启动失败不再被进程一直记住，下次请求会重新打开。
- 已解除的 `originIds` 迁移关联不会在重启后被重新写回。
- 产地目录会跟着地址栏里的筛选变化，不会停在上一次的区县。
- 从一条物产点到另一条物产时，标题和产地关联会换成当前条目。
- 已通过的视频用视频播放，不再塞进图片标签。

浏览器复核：从盘锦大米点进稻区再点盘锦碱地柿子，标题变为盘锦碱地柿子；从带区县筛选的产地目录点主导航「产地」，列表恢复为已发布产地。录像 `/opt/cursor/artifacts/client-nav-bugs-check.webm`。

## 本轮修复

无产品缺陷修复。

补充测试：`apps/web/tests/origin-archive.test.mjs` 中 `unlinking one fact does not delete or copy the other two`。覆盖解除物产关联、建立归属、解除归属，以及草稿/归档不进入消费者列表。

## 1. 全流程贯通

结果：部分通过。

方法：浏览器打开首页，等待地图脚本结束；再用页面链接走盘锦目录、物产详情、产地详情、关联物产。另用 HTTP 核对状态码。

实际结果：

- 底图在浏览器中显示未配置高德 Key。`/api/map-config` 的 `hasKey` 为 false。没有在真实底图上点击省、市、区县。
- 等价路径已走通：首页侧栏「已发布产地」→ 演示样例 · 盘锦稻区；`/chandi/211100` 市级目录 → 盘锦大米 → 产地详情 → 盘锦碱地柿子。
- 产地详情有演示横幅、位置、环境、实拍空状态、非实拍资料图，以及盘锦大米和盘锦碱地柿子。盘锦河蟹不在该区域产地的物产列表里。

证据：录像 `/opt/cursor/artifacts/acceptance-recheck.webm`（约 85 秒）。HTTP 摘要见 `/opt/cursor/artifacts/phase3-acceptance-http.log`：`/chandi/211100`、`/wuchan/ln-pj-rice`、`/chandi/origin/demo-pj-rice-region` 均为 200。

## 2. 数据关系正确性

结果：通过。

方法：自动化测试优先，再用维护界面做同样顺序的操作。

自动化（`pnpm test` 中的隔离用例，通过）：

- 基地单独关联盘锦河蟹后，再归入区域产地，区域产地的物产列表仍为空。
- 解除这条物产关联后，基地和区域产地都还在，归属也还在。
- 重新建立生产关系后，只解除归属，生产关系仍在，产地仍在。
- 修改归属说明、修改关联说明，互不影响。

界面复核（同一录像）：

- 把「核对用基地」关联盘锦河蟹，并归入演示稻区之后，稻区消费者页的物产仍只有盘锦碱地柿子和盘锦大米。基地出现在「下属基地」。
- 只解除归属后，基地页仍列出盘锦河蟹。
- 只解除物产关联后，「核对用基地」仍留在维护列表。

## 3. 管理端完整性

结果：通过。

方法：浏览器操作 `/weihu/chandi`。口令使用环境变量 / 仓库本地说明，不写入本报告。

实际做到：

- 新增产地「核对用基地」（具体基地、盘锦市代码、位置精度、来源依据、草稿）。
- 编辑精度说明为「核对点已改」，发布状态改为已发布。
- 建立物产关联，再编辑列表中可见；随后解除。
- 建立区域归属，再解除。
- 上传一张小 PNG，审核通过并勾选实拍，列表出现「核对图 · 实拍 · approved」。
- 改为已归档后刷新，维护列表仍在，并显示已归档。
- 刷新后维护页凭已保存的会话再次进入，不需要重新输入。

证据：同一录像。归档后的消费者目录不再列出该基地（见第 5 项）。

## 4. 数据持久化

结果：部分通过。生产环境尚未验证。

正式方案（设计，尚未在生产上执行）：

- 部署方式是 `cursor-cloud publish-app`。目标是无持久磁盘的应用容器。容器内 SQLite 或上传目录不能当正式存储。
- `apps/web/cursor-app.json` 声明 `database: postgres`。发布 `apps/web` 时平台创建 Postgres 并注入 `DATABASE_URL`。
- 产地、区域归属、物产关联、上传图片字节都在这个库的表里（`media_blobs.bytes`）。重新部署不依赖容器磁盘。
- 迁移：`apps/web/migrations/001_origin_archive.sql`，构建脚本 `pnpm build` 会执行 `node scripts/migrate.mjs`。未设置 `DATABASE_URL` 时该脚本跳过，由进程启动时对本地库做同样的迁移。

本机复核（不是生产）：

- 文件库关闭再打开：`pnpm test` 中 `file database keeps origins...` 通过。
- 本机 Postgres 按 `DATABASE_URL` 写入后关闭连接、去掉临时目录、新开连接：`postgres keeps rows...` 通过。输出为 1 passed。生产库地址本次没有，也没有发布。
- 开发进程重启后，先前写入的产地和 67 字节图片仍一致（上一轮已做，本轮未再停服务）。

没有 `DATABASE_URL` 时，本机数据在 `apps/web/.data/pglite`。这只说明进程重启能留下，不能写成生产已验证。

## 5. 数据真实性与隔离

结果：通过。

方法：看消费者页面和 API，并临时写入草稿再改为归档。

实际结果：

- 演示稻区和演示基地的卡片带「演示样例」。详情有演示横幅。资料图说明「不是产地实拍」。实拍区为空。
- 盘山县代码 `211122` 的产地目录为空，文案是还没有已发布的产地档案。
- 临时产地先存草稿：`/api/origins?cityAdcode=211100` 不含它。再改为归档：公开详情和页面都是 404。随后删除该探测记录。
- 界面上「核对用基地」归档后，`/chandi/origin?cityAdcode=211100` 不再列出它。
- 物产种子上的 `originIds` 仍为空；迁移用例确认旧 id 只会变成草稿关联，消费者列表不出现。

本地库残留：先前界面操作留下的「界面验收基地」仍是已发布、且不是 DEMO。它不在种子文件里，只在这台机器的 pglite 中。

## 6. 回归检查

结果：部分通过。

方法：`pnpm test`，外加页面抽查。

`pnpm test`：产地用例 10 passed、1 skipped（未设 `DATABASE_URL` 时跳过 Postgres 用例）；field-capture 全部 PASS；exact-adcode 全部 PASS（含 `211` 不补零、`panjin` 式 slug 在脚本中解析为 `211100`）。

页面：

- `/`、`/wuchan`、`/wuchan/ln-pj-rice`、`/jijie`、`/shengchanzhe`、`/laiyuan`、`/chandi/211100` 均为 200。
- `/chandi/211` 为 404。`/chandi/panjin` 为 301，指向 `/chandi/211100`。
- 物产库把城市筛到盘锦后，59 条变为 4 条，卡片有「来源 · DEMO」。
- 盘锦大米详情仍有来源标注，并链到产地。
- `/api/map-config` 不含 Web Service Key 字段。

未能验证：没有 Key，所以没有在真实底图上再点一遍省 → 市 → 区县下钻。行政区路由语义已按上面的 HTTP 结果核对。

## 未解决问题

1. 本环境没有高德 Key，真实底图点击下钻和产地点位点击未能验证。
2. 生产 Postgres 尚未验证。本次没有发布，也没有平台数据库地址。
3. 上传成功后，文件选择框仍显示刚才的文件名。再次保存可能重复上传。不阻断本次范围。
4. 本机 pglite 残留「界面验收基地」（已发布、非种子）。「核对用基地」已归档，消费者目录看不到。
5. 物产种子的发布状态仍是草稿，产地关联可以单独已发布。页面会同时出现两种状态，这是两套记录，不是自动推导。

## PR #3 变更文件清单

相对 `9a373b8`，加上本轮验收测试与本文件：

- `README.md`
- `apps/web/.env.example`
- `apps/web/README.md`
- `apps/web/app/components/AppHeader.vue`
- `apps/web/app/components/map/ChinaMap.vue`
- `apps/web/app/components/map/MapInfoPanel.vue`
- `apps/web/app/components/map/OriginLayer.ts`
- `apps/web/app/composables/useCatalog.ts`
- `apps/web/app/data/origins-demo.json`
- `apps/web/app/pages/chandi/[adcode].vue`
- `apps/web/app/pages/chandi/origin/[id].vue`
- `apps/web/app/pages/chandi/origin/index.vue`
- `apps/web/app/pages/index.vue`
- `apps/web/app/pages/laiyuan.vue`
- `apps/web/app/pages/weihu/chandi.vue`
- `apps/web/app/pages/wuchan/[id].vue`
- `apps/web/app/types/specialtyProduct.ts`
- `apps/web/cursor-app.json`
- `apps/web/docs/phase3-final-acceptance.md`
- `apps/web/migrations/001_origin_archive.sql`
- `apps/web/nuxt.config.ts`
- `apps/web/package.json`
- `apps/web/pnpm-lock.yaml`
- `apps/web/public/demo/not-field-capture.svg`
- `apps/web/scripts/migrate.mjs`
- `apps/web/server/api/maintain/compat.get.ts`
- `apps/web/server/api/maintain/media-upload.post.ts`
- `apps/web/server/api/maintain/media.delete.ts`
- `apps/web/server/api/maintain/media.post.ts`
- `apps/web/server/api/maintain/memberships.post.ts`
- `apps/web/server/api/maintain/memberships/[id].delete.ts`
- `apps/web/server/api/maintain/memberships/[id].put.ts`
- `apps/web/server/api/maintain/origins.post.ts`
- `apps/web/server/api/maintain/origins/[id].delete.ts`
- `apps/web/server/api/maintain/origins/[id].put.ts`
- `apps/web/server/api/maintain/relations.post.ts`
- `apps/web/server/api/maintain/relations/[id].delete.ts`
- `apps/web/server/api/maintain/relations/[id].put.ts`
- `apps/web/server/api/maintain/snapshot.get.ts`
- `apps/web/server/api/media/[mediaId].get.ts`
- `apps/web/server/api/origins/[id].get.ts`
- `apps/web/server/api/origins/by-product/[productId].get.ts`
- `apps/web/server/api/origins/index.get.ts`
- `apps/web/server/origin/archive.mjs`
- `apps/web/server/origin/bootstrap.mjs`
- `apps/web/server/origin/guard.mjs`
- `apps/web/server/origin/scope.mjs`
- `apps/web/server/origin/sql.mjs`
- `apps/web/server/utils/archiveHttp.ts`
- `apps/web/tests/origin-archive.test.mjs`

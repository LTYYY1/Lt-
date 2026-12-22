# 数据库

业务表和产地档案用同一个库。迁移文件在 `apps/web/migrations`，按文件名顺序执行：

1. `001_origin_archive.sql` 产地、物产关联、区域归属、旧媒体
2. `002_legacy_origin_dismissals.sql` 旧产地编号的处理记录
3. `003_v2_platform.sql` 账号、主体、基地、产品资料、生产记录、供应、审核、收藏
4. `004_v2_integrity.sql` 主体和基地的对应关系，以及复合外键
5. `005_offering_product_retarget.sql` 产品资料改挂公共物产时，生产记录跟着改

本地没有 `DATABASE_URL` 时，进程启动会在 `apps/web/.data/pglite` 执行这些文件。设置了 `DATABASE_URL` 时，`pnpm build` 里的 `scripts/migrate.mjs` 会对那一个 Postgres 执行还没跑过的文件。不要把连接串写进仓库或日志。

## 数据放在哪里

| 内容 | 位置 | 说明 |
| --- | --- | --- |
| 物产目录、专题、节气用的阅读档案 | 仓库 `apps/web/app/data/*.json` | 编辑选录或公开资料整理，不是已核验的生产者档案 |
| 演示产地 | 仓库 `apps/web/app/data/origins-demo.json` | 首次启动写入库，并标成演示 |
| 账号、主体、审核、供应等业务行 | 数据库 | 本地在 `.data/pglite`；正式环境才是外部 Postgres |
| V2 新上传的图片、视频、PDF | `apps/web/.data/media` | 库里只有元数据。没有对象存储，重新部署不会带走这些文件 |
| 旧产地媒体字节 | 表 `media_blobs` | 和 V2 的新文件不是同一套 |

仓库里的种子不要改成看起来像真实入驻。测试账号和测试主体应带「测试」字样，并标成演示。

## 关系

公共物产的编号（例如 `ln-dd-donggang-strawberry`）来自 JSON，不在数据库里建一张「物产主表」。数据库用这个编号去挂生产者的资料。

- 一个用户（`users`）可以加入多个主体（`organization_members`：主账号、管理者、提交者）。
- 主体（`organizations`）有主体类型，也有产业链角色。只有实际生产者能写生产记录。
- 基地（`bases`）通过 `base_parties` 挂到主体。`base_org_membership` 由触发器维持，用来保证供应和生产记录里的主体、基地对得上。
- 产品资料（`producer_offerings`）指向一条公共物产，也可以通过 `offering_base_relations` 声明在哪座基地生产。解除后 `released_at` 有值，公开页不再把它当成还在生产。
- 生产记录（`production_records`）必须同时对上主体、基地和产品资料。
- 供应（`supply_listings`）挂在产品资料上，可以带基地。有货、无货和截止日期分开记。过了截止日期，公开页不再显示有货。
- 产地档案（`origins`）是另一套。物产和产地的关系在 `product_origin_relations`。基地挂到区域型产地用 `base_region_links`，这不会自动变成「这里生产哪种物产」。
- 审核过程在 `review_events`。文件在 `platform_files` 和 `platform_file_links`。
- 收藏、关注在 `user_saves`。浏览记录在 `browse_events`。留言在 `inquiries`。反馈在 `feedback_reports`。
- 运营可调的目录状态在 `catalog_shelf`、`homepage_features`、`topic_items`、`product_aliases`、`product_redirects`、`season_windows`、`related_links`。

## 什么会公开

公开页只看已经公开、且没有删除的记录。

- 主体下架后：主体页、搜索里的生产者、物产页上的生产记录和供应、关注动态里的记录和供应，都会一起消失。
- 公共物产下架后：发现列表、搜索、物产详情里的生产者内容、统计里的公开记录和「当前有货」都会撤下。
- 产地下架或归档后：搜索和产地列表不再出现，详情接口也不再公开。
- 基地有自己的公开状态。主体下架不会自动把已经公开的基地从地图上抹掉；要基地也消失，需要把基地下架。精确坐标只有在提交人选择公开、并且坐标系是 GCJ-02 时才会出现在地图上。

统计里的「当前有货」按上海日期计算，并且只统计主体、产品资料都还公开、物产也没有下架的供应。过期供应不算有货。

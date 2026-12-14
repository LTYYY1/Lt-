# V2.0 生产者工作台、运营后台与统一数据

这份说明给下一任维护者。它记录这一轮在试点分支之上实际做了什么、数据放在哪里、哪些事跑过、哪些事没有。

工作从试点分支 `cursor/liaoning-discovery-publish-b453` 的提交 `04e93f9bc5042b986f2b5e91063426228382b0c4`（PR #6 的 merge commit）开出。正式 `main` 仍是 `eb411349b2ffa4405f3214cb82d168e4106a7264`，没有改。没有合并，没有发布。

产品定位没有改：发现中国好物，走进真实产地。地图是入口，特色物产是内容，产地是连接，生产者是核心。不是商城，不是黄页，不是政府农业平台。

## 这一轮接上了什么

第一至第四阶段的地图、物产目录、产地档案、节气、专题和品牌页面都还在。新增的是同一套库上的账号、主体、基地、生产者自己的产品资料、生产记录、供应、审核和消费者互动。

`/jijie` 仍是辽宁月份日历，`/jieqi` 仍是全国节气。首批 10 条阅读档案仍是未核实的公开资料候选，没有被改成生产者记录或实地核验。

## 数据放在哪里

迁移文件：`apps/web/migrations/003_v2_platform.sql`。和产地档案用同一个库。`pnpm build` 里的 `scripts/migrate.mjs` 会按文件名顺序执行还没跑过的 SQL。本地没有 `DATABASE_URL` 时，进程启动也会跑同一批迁移。

| 环境 | 业务表 | V2 图片和视频 | 进程正常关闭后再开 | 重新部署 |
| --- | --- | --- | --- | --- |
| 没有 `DATABASE_URL` | `apps/web/.data/pglite` | `apps/web/.data/media` 里的文件，库里只存元数据 | 这一轮做过一次，测试主体和「无货」还在 | 不保留。这不是正式库 |
| 有 `DATABASE_URL` | 平台 Postgres | 仍是本机媒体目录，没有对象存储 | 生产库没有在本环境验证 | 表设计上可以留下；文件不会留下 |

产地档案原有的 `media_blobs` 仍把旧媒体字节放在库里。V2 的新文件不进这张表，也不进任何 bytea 列。`platform_files` 只有大小、校验和、存储名和审核状态。

强制杀掉正在写库的进程之后，这个本地文件库有一次没能重新打开。正常关掉进程再打开，数据还在。不要把这次正常关闭的结果写成生产库已验证。

## 主要的表

用户和主体分开。一个主体可以有多个账号（`organization_members`：主账号、管理者、提交者）。

- `users`、`sessions`、`phone_challenges`、`platform_roles`
- `organizations`：主体类型和产业链角色分开。经销商、采购商、品牌商、代理商不能标成实际生产者
- `bases`、`base_parties`（创建者、经营者、管理者、提交者）、`base_region_links`（明确挂到区域型产地，不带出物产关系）
- `producer_offerings`：挂在已有公共物产 id 下面，不改写目录 JSON
- `offering_base_relations`：生产和基地的关系，要有说明。解除后 `released_at` 有值，公开页不再把它当成还在生产
- `production_records`、`supply_listings`
- `platform_files`、`platform_file_links`
- `review_events`：审核人、时间、意见和状态变化
- `user_saves`、`browse_events`、`inquiries`、`feedback_reports`
- `catalog_shelf`、`homepage_features`、`topic_items`、`product_aliases`、`product_redirects`、`season_windows`、`related_links`

内容状态：草稿、待提交、待审核、审核通过、已退回、已公开、已下架、已归档。审核通过的标记是「平台已审核，未经实地核验」。实地核验要另一次动作并写依据。生产者改不了审核结论。已公开的内容一经修改，会回到草稿，公开页先撤下，直到再次审核。

供应的有货、无货和截止日期可以在已公开之后直接改，页面按当天判断。过了截止日期不再显示有货。

精确坐标默认不公开。没有提交人确认的 GCJ-02，地图不画点。不会按名称生成坐标。

手机号、证明材料、内部电话默认不公开。

重要数据用软删除或归档字段，不用名称当关联。

## 入口

消费者：`/denglu`、`/zhuce`、`/shoucang`（个人中心）、物产页上的公开资料、`/zhuti/{id}`、`/jidi/{id}`。搜索仍在 `/wuchan`，会同时列出物产、产地、基地、生产者、经营主体和专题。

生产者工作台：`/gongzuo`。手机浏览器可以换行看到全部栏目。不是 App，也不是小程序。

运营后台：`/yunying`。不放在主导航里。第一个运营账号只在还没有任何运营账号时，从 `/yunying/chushi` 创建一次。

分享用的就是这些页面地址。

## 接口

都在 `/api/v2` 下面，身份用 httpOnly cookie。权限在服务端按角色和主体归属检查。

- 账号：`/auth/register`、`/auth/login`、`/auth/logout`、`/auth/me`、`/auth/profile`、`/auth/password`、`/auth/phone-challenge`、`/bootstrap-admin`
- 公开：`/editorial`、`/search`、`/catalog`、`/public/products/{id}/live`、`/public/orgs/{id}`、`/public/bases/{id}`、`/public/map-bases`、`/files/{id}`
- 读者：`/me/saves`、`/me/history`、`/me/feed`、`/me/inquiries`、`/me/reports`
- 生产者：`/producer/dashboard`、`/producer/orgs`、`/producer/bases`、`/producer/offerings`、`/producer/records`、`/producer/supplies`、`/producer/files`、`/producer/inquiries`
- 运营：`/ops/queue`、`/ops/review`、`/ops/stats`、`/ops/list/{orgs|bases|records|supplies|files|reports}`、`/ops/shelf`、`/ops/homepage`、`/ops/topics`、`/ops/aliases`、`/ops/merge`、`/ops/seasons`、`/ops/files/{id}/review`

上传不能自己把审核状态写成通过。文件类型按文件头判断，不信浏览器声明。图片和视频有大小上限。证明材料可以是 PDF，不对外展示。

## 环境

变量名仍以 `apps/web/.env.example` 为准。没有新增短信变量。没有短信服务时，`/auth/phone-challenge` 返回 `sent: false`，手机号保持未验证。不要配一个假的成功。

没有把口令、数据库连接串或地图密钥写进仓库。

## 实际跑过什么

自动化：`cd apps/web && pnpm test`。其中 `tests/v2-platform.test.mjs` 覆盖入驻、基地、物产关系、生产记录、供应过期、收藏隔离、越权、退回、下架、关系解除、经销商不能写生产记录、合并不搬走产品资料、别名搜索和月份记录。产地档案和第四阶段原有测试仍通过。生产 Postgres 那一条仍因没有 `DATABASE_URL` 跳过。

业务流程：对正在运行的本地开发服务走了注册、审核、上传 PNG、公开、消费者读取、改成无货后页面同步、读者进不了运营接口、生产者进不了运营接口。文件字节从 `/api/v2/files/{id}` 读出，不在 `media_blobs` 里。

正常关掉开发服务再打开本地文件库，测试主体还在，供应仍是无货。随后再启动服务，公开接口仍返回这条无货供应。

浏览器看过桌面和约 390px 宽的手机宽度：首页、物产页上的测试资料和「当前无货」、生产者工作台、运营统计。统计数字来自当时库里的计数，不是写死在页面上的。

## 还没做到或受环境限制

- 生产 Postgres、重新部署后的数据、对象存储：没验证。
- 真实高德底图上点击省市区和这个测试基地的点：本环境没有地图密钥。
- 短信：没有服务，验证码没有发送。
- 真实生产者、真实基地、手机真机拍照和录像：没有。浏览器里的压缩函数没有在这次截图里再传一张照片。单元测试传过一张小 PNG；视频只在自动化里用过一个很小的 mp4 文件头，没有转码。
- 订单、支付、物流、售后：不做。
- 微信小程序：不做。第四阶段文档里「小程序优先」已被这一轮的要求改成手机浏览器。
- 没有真实用户验收。测试主体名称都带「【测试】」。

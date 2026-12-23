# 主要接口

除了单独列出的地图和产地接口，V2 都在 `/api/v2` 下面。身份用登录后的 httpOnly cookie。下面的路径都要加上 `/api/v2` 前缀。失败时返回说明文字，不会返回密码或密钥。

## 账号

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| POST | `/auth/register` | 用手机号、密码、称呼注册并登录。手机号保持未验证 |
| POST | `/auth/login` | 登录 |
| POST | `/auth/logout` | 退出并作废这一次登录 |
| GET | `/auth/me` | 当前用户。未登录时用户为空 |
| PATCH | `/auth/profile` | 改称呼。换手机号要带当前密码，新号码重新变为未验证 |
| POST | `/auth/password` | 改密码。成功后只保留新的登录 |
| POST | `/auth/phone-challenge` | 查看手机验证。当前没有短信服务，`sent` 为 false，`smsConfigured` 为 false，不会把号码标成已验证 |
| POST | `/bootstrap-admin` | 一次性创建第一位管理员。请求头 `x-platform-bootstrap-token` 必须和服务器环境变量一致。成功后永久关闭 |

## 读者

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET/POST/DELETE | `/me/saves` | 读取、添加、取消收藏或关注 |
| POST | `/me/saves/import` | 把这台浏览器里未登录时的收藏并入账号 |
| GET/POST | `/me/history` | 浏览记录 |
| GET | `/me/feed` | 关注的主体有没有新的公开记录或供应 |
| POST/GET | `/me/inquiries` | 给公开主体留言，或看自己发出的留言 |
| POST | `/me/reports` | 提交资料反馈 |

## 公开内容

这些接口不要求登录。

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/editorial` | 上下架、首页推荐、专题顺序、别名 |
| GET | `/search?q=` | 搜索物产、产地、基地、生产者、经营主体、专题 |
| GET | `/catalog` | 公共物产选项，供生产者挂接 |
| GET | `/public/products/{id}/live` | 某条物产下已经公开的生产者资料、记录和供应 |
| GET | `/public/orgs/{id}` | 已公开主体。未公开返回找不到 |
| GET | `/public/bases/{id}` | 已公开基地。未选择公开的坐标不会出现 |
| GET | `/public/map-bases` | 地图上的已公开基地 |
| GET | `/public/recent-records` | 首页上最近的公开生产记录 |
| GET | `/files/{id}` | 读取允许公开或允许本人查看的文件 |

## 生产者

必须登录，并且是该主体的成员。主体公开之后才能提交基地、产品和供应。

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/producer/dashboard?orgId=` | 工作台 |
| POST/PATCH | `/producer/orgs` | 创建或修改主体 |
| POST | `/producer/orgs/{id}/submit` | 提交审核 |
| POST/PATCH | `/producer/bases`、`/producer/offerings`、`/producer/records`、`/producer/supplies` | 创建或修改 |
| POST | 对应路径加 `/submit` | 提交审核 |
| POST | `/producer/supplies/{id}/stock` | 已公开的供应可以直接改有货、无货和截止日期 |
| POST | `/producer/offerings/{id}/bases` | 声明产品在哪座基地生产 |
| POST | `/producer/relations/{id}/release` | 解除基地关系 |
| POST | `/api/v2/producer/files` | 上传图片、视频或证明材料。这是单独的 multipart 接口。上传的人不能自己写成审核通过 |

## 运营

只有管理员和运营人员可以调用。管理员才能改运营账号。

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/ops/queue`、`/ops/stats`、`/ops/list/{kind}` | 待审、统计、列表 |
| POST | `/ops/review` | 通过、退回、公开、下架。退回和下架要写意见。审核通过不会自动变成实地核验 |
| POST | `/ops/field-verify` | 单独标记实地核验，必须写依据 |
| POST | `/ops/files/{id}/review` | 通过或退回图片、视频 |
| POST | `/ops/shelf` | 公共物产上架、下架或归档 |
| POST | `/ops/homepage`、`/ops/topics`、`/ops/aliases`、`/ops/seasons`、`/ops/related`、`/ops/merge` | 首页、专题、别名、地区月份、相关物产、合并指向 |

## 地图和产地

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/api/map-config` | 是否配置了底图密钥，以及底图所需的 JS Key。响应里没有 Web 服务密钥 |
| GET | `/api/map/district` | 服务器代理的行政区查询。没有 Web 服务密钥时返回明确失败，不把密钥写进响应 |
| GET | `/api/origins`、`/api/origins/{id}`、`/api/origins/by-product/{id}` | 已发布的产地档案 |

产地维护接口在 `/api/maintain/*`，使用服务器端的维护口令，不放在公开页面导航里。

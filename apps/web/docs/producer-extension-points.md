# 生产者手机端、视频与生产记录：预留的扩展点

2026-12-14 的 V2 已在手机浏览器里做了工作台、上传和审核，说明见 `v2-platform.md`。下面从「已有的类型」起，是第四阶段当时的预留记录，保留原样。当时写的「微信小程序优先」没有做成小程序；V2 按后来的要求只做手机浏览器。

第四阶段当时只建模和预留，不实现后台、不实现上传、不实现审核。

## 已有的类型

`apps/web/app/types/producerExtension.ts`

| 类型 | 用途 |
| --- | --- |
| `ProductionRecord` | 生产者在某个日期记录的一个环节（备耕、播种、生长、管理、采收、加工、包装）。必须有 `producerId`；`originId`、`productId` 可选且显式，互相不推断。 |
| `MediaUploadIntent` | 手机端上传照片、视频、语音前的握手占位。上传、审核之后才会产生 `MediaRecord`。 |
| `ProducerSubmission` | 一次提交里包含的多条记录及其状态。 |
| `ProducerClientChannel` | 微信小程序优先，移动网页兜底。 |

生产记录的图片和视频沿用第二阶段的 `MediaRecord` / `MediaLink`，`entityType` 为 `production_record`。它们按 `reviewStatus` 区分，只有 `approved` 才会在页面出现。

## 已有的展示位

- `ProductionTimeline.vue`：物产详情页的「生产过程」。读取 `app/data/production-records-seed.json`，只展示 `reviewStatus = approved` 且关联到该物产或其生产者的记录。该种子现在是空数组，所以页面显示诚实的空状态：没有记录，也不用图片或文字补位。
- 物产详情页的「生产者」区：仍然只读 `product.producerIds`。

## 不会发生的事

- 不会因为有记录就自动补出产地、生产者或物产之间的关联。
- 不会把 DEMO 样例写成生产者提交。`sourceType` 为 `PRODUCER_SUBMITTED` 的内容只能来自真实提交。
- 没有 `PLATFORM_VERIFIED`，除非将来有明确的核验流程。

## 接入时需要做的事（不在本阶段）

1. 生产者身份与账号体系，以及手机端登录。
2. 上传存储与病毒、内容审核；上传意图的签名地址。
3. 审核后台：把 `submitted` 推进到 `approved` 或 `rejected`。
4. 把记录从种子换成数据库表，沿用同样的字段。
5. 收藏与关注：现在只在本机浏览器里，接入账号后换掉 `app/utils/interactionStore.ts` 的存储适配器即可。

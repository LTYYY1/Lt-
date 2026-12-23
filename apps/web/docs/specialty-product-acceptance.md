# Phase 2 验收步骤（特色物产 · 再收严）

本地：`NUXT_TELEMETRY_DISABLED=1 pnpm run dev` → http://127.0.0.1:3000

## 必须保持（f012636 已达标）

- 详情 `producersForProduct` 只读 `producerIds`；空 →「暂无关联生产者」  
- 三维徽章独立；无 Unsplash 假封面  
- 地图/目录 adcode 过滤；区县空态不顶替；`/chandi` 非真实产地页  
- 59 条 DEMO：`originIds` / `producerIds` 空；三维分列  

## 本轮新增验收

1. **独立媒体**  
   - 类型含 `MediaRecord` + `MediaLink`（entityType+entityId，product 时 entityId=product_id）  
   - 字段含 mediaId / mediaType / mediaUrl / sourceType / sourceUrl / capturedAt / reviewStatus  
   - `media-seed.json`：media=[]、links=[]  
   - 物产 JSON **无**嵌套 media 数组  

2. **详情业务链**  
   - 可见「物产详情 → 关联产地 → 关联生产者」结构  
   - 产地：结构化槽位字段（名称/adcode/关系说明/影像位）；空 →「待补充」  
   - 生产者：结构化槽位；空 →「暂无关联生产者」  
   - 有 ID 时仍是列表槽位，不是一句「已关联 N 处」  

3. **adcode 路由**  
   - 市级目录 URL 为 `/chandi/210100` 形式  
   - `/chandi/shenyang` 会重定向到 adcode  
   - `/chandi/211`、`/chandi/2101` → 404（不补零成辽阳/沈阳）  
   - 首页十四城、地图「打开市级目录」、物产详情目录链均走 adcode  
   - 生产者**列表与详情**均只读 `producerIds`；列表不得显示 seed.products[] 名称  

4. **媒体规则一致**  
   - 卡片与详情共用 field-capture；官方 DEMO 无实拍时双方均为占位  
   - 隔离 fixture：`tests/fixtures/media-field-capture.fixture.json` + `scripts/verify-field-capture.mjs`  

5. **文档 / PR**  
   - `specialty-product-model.md`、`specialty-product-acceptance.md`、PR 描述已更新  
   - 不自合并、不重发线上站点  
   - seed `meta.phase2Ops.media` 与独立 MediaRecord 模型一致  


## 引用来源

- 辽宁省农产品区域公用品牌名单（2018–2025）：seed `meta.primaryCatalogSource`  
- 行政区划六位码：国家标准公开体系  

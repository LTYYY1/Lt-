# Phase 2 验收步骤（特色物产 · 运营底线）

本地：`NUXT_TELEMETRY_DISABLED=1 pnpm run dev` → http://127.0.0.1:3000

## 清单

1. **书面模型**  
   - `docs/specialty-product-model.md` + `app/types/specialtyProduct.ts`  
   - SourceType / RecordStatus / DataMode **三分开展示与文档**  
   - `media[]`、`originIds`、`producerIds`、`variety` 等全国可扩展字段已预留  

2. **种子**  
   - 每条 `sourceType`、`recordStatus`、`dataMode` 独立字段  
   - `producerIds=[]`、`originIds=[]`、`media=[]`（辽宁 DEMO）  

3. **地图 adcode 过滤**  
   - 辽宁 → 市 → 康平有数据；和平区（210102）空态，无沈阳 dump  

4. **详情关系**  
   - `producerIds` 空 → **不出现任何生产者列表/样例挂载**  
   - `originIds` 空 → 「待补充」  
   - 无 `isFieldCapture` 媒体 → 中性占位「暂无产地实拍影像」，无 Unsplash 假完整感  

5. **产区入口**  
   - `/chandi/[slug]` 文案标明「市级目录入口 · 非真实产地页」，列表按 cityAdcode 过滤  

6. **三维徽章**  
   - 卡片 / 详情可见「来源 · …」「状态 · …」「模式 · …」三类标签，互不合并  

7. **PR**  
   - 同一 PR #2；不自合并、不重发 publish  

## 引用来源

- 辽宁省农产品区域公用品牌名单（2018–2025）：seed `meta.primaryCatalogSource`  
- 行政区划六位码：国家标准公开体系（与高德 DistrictLayer adcode 对齐）  

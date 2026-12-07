# Phase 2 验收步骤（特色物产）

本地：`NUXT_TELEMETRY_DISABLED=1 pnpm run dev` → http://127.0.0.1:3000

## 清单

1. **书面模型**  
   - 打开 `docs/specialty-product-model.md` 与 `app/types/specialtyProduct.ts`  
   - 确认 SourceType 四值、originIds/producerIds 预留说明存在  

2. **种子 DEMO + adcode**  
   - `app/data/liaoning-catalog-seed.json` 每条 `sourceType=DEMO`、`dataMode=DEMO`  
   - 均有 `provinceAdcode=210000` 与 `cityAdcode`；有县域的条目含 `countyAdcode`  

3. **地图 adcode 过滤**  
   - 选辽宁省 → 概览出现 DEMO 物产且带来源标签  
   - 选沈阳市 → 仅沈阳 `cityAdcode=210100` 条目  
   - 选康平县（210123）→ 仅康平条目  
   - 选和平区（210102）→ **空态**「该区县 DEMO 目录暂无条目」，**不得**出现沈阳全市物产  

4. **详情**  
   - 点击概览或物产库条目 → `/wuchan/[id]`  
   - 可见品类、季节参考、详情、来源标签  
   - 「真实产地关联」为 **待补充**（originIds 空）  

5. **来源标签一致性**  
   - 首页卡片、物产库、地图概览、详情、来源说明页均展示 `DEMO 草稿`（或对应类型）  

6. **地图引擎未替换**  
   - 仍为单实例高德 DistrictLayer 下钻；ProductLayer 仅接收 setData，不另起引擎  

7. **PR**  
   - 基于 `cursor/liaoning-discovery-publish-b453` 开 PR，**不自合并**、不碰官方 `main`、不重发 publish  

## 引用来源（不得编造统计）

- 辽宁省农产品区域公用品牌名单（2018–2025）：见 seed `meta.primaryCatalogSource`  
- 行政区划六位码：国家标准行政区划代码公开体系（与高德 DistrictLayer adcode 对齐）  

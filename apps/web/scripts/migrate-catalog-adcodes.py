#!/usr/bin/env python3
"""Migrate liaoning-catalog-seed.json → SpecialtyProduct shape with DEMO + adcodes."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED_PATHS = [
    ROOT / "app/data/liaoning-catalog-seed.json",
    ROOT / "data/liaoning-catalog-seed.json",
]

PROVINCE_ADCODE = "210000"
PROVINCE_NAME = "辽宁省"

# Prefecture-level cities (short catalog name → adcode + official display name)
CITY_MAP = {
    "沈阳": ("210100", "沈阳市"),
    "大连": ("210200", "大连市"),
    "鞍山": ("210300", "鞍山市"),
    "抚顺": ("210400", "抚顺市"),
    "本溪": ("210500", "本溪市"),
    "丹东": ("210600", "丹东市"),
    "锦州": ("210700", "锦州市"),
    "营口": ("210800", "营口市"),
    "阜新": ("210900", "阜新市"),
    "辽阳": ("211000", "辽阳市"),
    "盘锦": ("211100", "盘锦市"),
    "铁岭": ("211200", "铁岭市"),
    "朝阳": ("211300", "朝阳市"),
    "葫芦岛": ("211400", "葫芦岛市"),
}

# County / district / county-level city names as used in seed → adcode
# Sources: GB/T 2260-style six-digit codes (public administrative division codes).
COUNTY_MAP = {
    "苏家屯区": "210111",
    "浑南区": "210112",
    "沈北新区": "210113",
    "康平县": "210123",
    "新民市": "210181",
    "旅顺口区": "210212",
    "瓦房店市": "210281",
    "庄河市": "210283",
    "岫岩满族自治县": "210323",
    "桓仁满族自治县": "210522",
    "东港市": "210681",
    "凤城市": "210682",
    "北镇市": "210782",
    "盖州市": "210881",
    "阜新蒙古族自治县": "210921",
    "彰武县": "210922",
    "灯塔市": "211081",
    "西丰县": "211223",
    "昌图县": "211224",
    "建平县": "211322",
    "喀喇沁左翼蒙古族自治县": "211324",
    "北票市": "211381",
    "凌源市": "211382",
}

CATEGORY_PATH_TO_ID = {
    "果蔬·浆果": ("cat-fruit-berry", "浆果"),
    "果蔬·果品": ("cat-fruit-fruit", "果品"),
    "果蔬·坚果": ("cat-fruit-nut", "坚果"),
    "果蔬·瓜类": ("cat-fruit-melon", "瓜类"),
    "果蔬·蔬菜": ("cat-fruit-veggie", "蔬菜"),
    "果蔬·食用菌": ("cat-fruit-mushroom", "食用菌"),
    "水产品": ("cat-aquatic", "水产品"),
    "粮油·粳米": ("cat-grain-rice", "粳米"),
    "粮油·杂粮": ("cat-grain-misc", "杂粮"),
    "粮油·油料": ("cat-grain-oil", "油料"),
    "粮油·薯类": ("cat-grain-tuber", "薯类"),
    "粮油·豆类": ("cat-grain-bean", "豆类"),
    "地方加工食品·酒类": ("cat-processed-wine", "酒类"),
    "地方加工食品·调味品": ("cat-processed-seasoning", "调味品"),
    "畜产品": ("cat-livestock", "畜产品"),
    "中药材": ("cat-herb", "中药材"),
    "其他·蜂产品": ("cat-other-bee", "蜂产品"),
    "其他·花卉": ("cat-other-flower", "花卉"),
}

RECORD_STATUS_MAP = {
    "pending_manual_review": "draft",
    "draft": "draft",
    "published": "published",
    "archived": "archived",
}


def migrate_product(raw: dict) -> dict:
    city_short = raw["city"]
    if city_short not in CITY_MAP:
        raise SystemExit(f"Unknown city: {city_short} ({raw['id']})")
    city_adcode, city_name = CITY_MAP[city_short]

    county_name = raw.get("county") or None
    county_adcode = None
    if county_name:
        if county_name not in COUNTY_MAP:
            raise SystemExit(f"Unknown county: {county_name} ({raw['id']})")
        county_adcode = COUNTY_MAP[county_name]

    path = raw["category"]
    if path not in CATEGORY_PATH_TO_ID:
        raise SystemExit(f"Unknown category path: {path} ({raw['id']})")
    category_id, category_name = CATEGORY_PATH_TO_ID[path]

    # catalogNotes = public list / GI remarks; detail = narrative body. Never copy notes into detail.
    notes = raw.get("giOrCatalogNotes") or raw.get("catalogNotes") or None
    summary = raw.get("summary") or "资料待补"
    existing_detail = raw.get("detail")
    if existing_detail and existing_detail != notes:
        detail = existing_detail
    elif summary != "资料待补":
        detail = summary
    else:
        detail = "详情待补。本条为辽宁 DEMO 目录草稿，非正式统计。"

    season_status = raw.get("verificationStatus") or "unknown"
    review = raw.get("reviewStatus") or "pending_manual_review"
    record_status = RECORD_STATUS_MAP.get(review, "draft")

    return {
        "id": raw["id"],
        "name": raw["name"],
        "categoryId": category_id,
        "categoryName": category_name,
        "categoryPath": path,
        "variety": raw.get("variety"),
        "seasonMonths": raw.get("seasonMonths") or [],
        "seasonStatus": season_status,
        "summary": summary,
        "detail": detail,
        "provinceAdcode": PROVINCE_ADCODE,
        "cityAdcode": city_adcode,
        "countyAdcode": county_adcode,
        "provinceName": PROVINCE_NAME,
        "cityName": city_short,
        "countyName": county_name,
        "originIds": [],
        # Explicit relations only — never reverse-fill from producers seed.
        "producerIds": list(raw.get("producerIds") or []),
        # Three independent dimensions (do not derive across).
        "sourceType": raw.get("sourceType") or "DEMO",
        "sourceNote": raw.get("sourceNote")
        or "辽宁试点 DEMO 目录草稿；条目整理自公开品牌名录等可溯源线索，非正式入驻核验。",
        "sources": raw.get("sources") or [],
        "recordStatus": raw.get("recordStatus") or record_status,
        "dataMode": raw.get("dataMode") or "DEMO",
        "catalogNotes": notes,
        # Media is independent (media-seed.json MediaRecord + MediaLink); do not nest here.
    }


def main() -> None:
    src = SEED_PATHS[0]
    data = json.loads(src.read_text(encoding="utf-8"))
    products = [migrate_product(p) for p in data["products"]]

    # Sanity: county codes belong under city codes
    for p in products:
        if p["countyAdcode"] and p["countyAdcode"][:4] != p["cityAdcode"][:4]:
            raise SystemExit(
                f"Adcode mismatch {p['id']}: county {p['countyAdcode']} vs city {p['cityAdcode']}"
            )

    data["products"] = products
    data["meta"]["version"] = "2026-12-07-phase2"
    data["meta"]["title"] = "辽宁特色物产 DEMO 种子（adcode 筛选主键）"
    data["meta"]["phase"] = 2
    data["meta"]["sourceTypeDefault"] = "DEMO"
    data["meta"]["dataModeDefault"] = "DEMO"
    data["meta"]["filterKey"] = "adcode"
    data["meta"]["adcodeNote"] = (
        "provinceAdcode/cityAdcode/countyAdcode 为筛选主键（六位行政区划代码）；"
        "provinceName/cityName/countyName 仅展示。区县无 countyAdcode 匹配时诚实空态，不用上级城市条目顶替。"
    )
    data["meta"]["honestyRules"] = list(
        dict.fromkeys(
            (data["meta"].get("honestyRules") or [])
            + [
                "全站展示须带来源标签 DEMO|PUBLIC_SOURCE|PRODUCER_SUBMITTED|PLATFORM_VERIFIED",
                "筛选主键为 adcode，禁止长期依赖名称匹配",
                "originIds 为空时详情产地关联位显示「待补充」，禁止用上级城市物产顶替",
            ]
        )
    )

    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    for path in SEED_PATHS:
        path.write_text(text, encoding="utf-8")
        print(f"wrote {path} ({len(products)} products)")


if __name__ == "__main__":
    main()

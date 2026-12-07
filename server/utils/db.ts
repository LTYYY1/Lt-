import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type SourceLevel = "A" | "B" | "C" | "D" | "E";
export type ReviewStatus = "draft" | "pending" | "published" | "rejected";
export type SeasonVerification = "sourced" | "estimated" | "unknown";

export interface User {
  id: string;
  phone: string;
  passwordHash: string;
  name: string;
  role: "consumer" | "producer";
  createdAt: string;
}

export interface Region {
  id: string;
  name: string;
  level: "country" | "province" | "city" | "county";
  parentId: string | null;
  intro: string;
  sourceNote: string;
}

export interface Product {
  id: string;
  name: string;
  aliases: string[];
  category: string;
  summary: string;
  description: string;
  seasonNote: string;
  sourceLevel: SourceLevel;
  sourceNote: string;
  coverTone: string;
  /** 季节诚实标签：有来源 / 待核验 / 季节未核验 */
  verificationStatus?: SeasonVerification;
}

export interface ProductRegion {
  id: string;
  productId: string;
  regionId: string;
  relationType: "地方特色关联" | "主要产区" | "广泛分布";
  evidence: string;
  confidence: SourceLevel;
}

export interface Producer {
  id: string;
  userId: string;
  displayName: string;
  type: "个人生产者" | "家庭农场" | "合作社" | "农业企业";
  regionId: string;
  bio: string;
  verification: "账号已验证" | "资料待核验";
  publicContact: string;
  externalChannel: string;
}

export interface Farm {
  id: string;
  producerId: string;
  name: string;
  regionId: string;
  locationPublic: "不公开精确位置，仅到县级";
  description: string;
}

export interface ProducerProduct {
  id: string;
  producerId: string;
  productId: string;
  role: "生产" | "加工" | "经销";
  status: ReviewStatus;
}

export interface Availability {
  id: string;
  producerId: string;
  productId: string;
  status:
    | "未提供"
    | "尚未上市"
    | "即将上市"
    | "正在上市/接受咨询"
    | "有货（自报）"
    | "供应有限"
    | "暂时售罄"
    | "接受预订"
    | "本季结束";
  note: string;
  updatedAt: string;
  expiresAt: string;
}

export interface RecordItem {
  id: string;
  producerId: string;
  farmId: string | null;
  productId: string;
  stage: string;
  eventTime: string;
  publishedAt: string;
  description: string;
  photoUrl: string | null;
  reviewStatus: ReviewStatus;
}

export interface Inquiry {
  id: string;
  consumerId: string;
  producerId: string;
  productId: string | null;
  topic: string;
  message: string;
  reply: string | null;
  createdAt: string;
}

export interface Follow {
  id: string;
  userId: string;
  targetType: "producer" | "product" | "region";
  targetId: string;
}

export interface Favorite {
  id: string;
  userId: string;
  targetType: "product" | "region" | "topic";
  targetId: string;
}

export interface DB {
  users: User[];
  regions: Region[];
  products: Product[];
  productRegions: ProductRegion[];
  producers: Producer[];
  farms: Farm[];
  producerProducts: ProducerProduct[];
  availability: Availability[];
  records: RecordItem[];
  inquiries: Inquiry[];
  follows: Follow[];
  favorites: Favorite[];
}

const dataDir = join(process.cwd(), "data");
const dbFile = join(dataDir, "store.json");
const seedsDir = join(dataDir, "seeds");

const CITY_CODE: Record<string, string> = {
  沈阳: "sy",
  大连: "dl",
  鞍山: "as",
  本溪: "bx",
  丹东: "dd",
  辽阳: "ly",
  盘锦: "pj",
  朝阳: "cy",
  葫芦岛: "hld",
  锦州: "jz",
  营口: "yk",
  铁岭: "tl",
  抚顺: "fs",
  阜新: "fx",
};

const COVER_TONES = [
  "linear-gradient(135deg,#8b3a2f,#d4a574)",
  "linear-gradient(135deg,#2f4a3c,#a8c4a0)",
  "linear-gradient(135deg,#3d4f6f,#9db4c8)",
  "linear-gradient(135deg,#6b4c2a,#c9a66b)",
  "linear-gradient(135deg,#5c3d5e,#c4a0b8)",
  "linear-gradient(135deg,#1f4d3a,#7fa890)",
  "linear-gradient(135deg,#7a3b2e,#e0b089)",
  "linear-gradient(135deg,#2c5548,#b7c9a8)",
];

type SeedSource = { title: string; url?: string | null; publisher?: string | null; date?: string | null };
type CatalogProduct = {
  id: string;
  name: string;
  city: string;
  county?: string | null;
  category: string;
  seasonMonths: number[];
  verificationStatus: SeasonVerification;
  sources: SeedSource[];
  giOrCatalogNotes?: string;
  summary?: string;
  reviewStatus?: string;
};
type SeedProducer = {
  id: string;
  name: string;
  uiLabel: string;
  orgType: Producer["type"];
  location: { text: string };
  externalLinks?: { title: string; url?: string | null }[];
  products: string[];
  shortStory: string;
  storySource?: string;
};

function hashPassword(password: string, salt?: string) {
  const s = salt || randomBytes(8).toString("hex");
  const hash = scryptSync(password, s, 32).toString("hex");
  return `${s}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const next = scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, "hex");
  return prev.length === next.length && timingSafeEqual(prev, next);
}

function loadJson<T>(filename: string): T {
  return JSON.parse(readFileSync(join(seedsDir, filename), "utf-8")) as T;
}

function cityRegionId(city: string) {
  const code = CITY_CODE[city];
  if (!code) throw new Error(`未知城市：${city}`);
  return `ln-${code}`;
}

function countyRegionId(city: string, county: string) {
  return `${cityRegionId(city)}-${createHash("sha1").update(county).digest("hex").slice(0, 8)}`;
}

function seasonHonesty(status: SeasonVerification) {
  if (status === "sourced") return "有来源";
  if (status === "estimated") return "待核验";
  return "季节未核验";
}

function sourceLevelFor(status: SeasonVerification): SourceLevel {
  if (status === "sourced") return "B";
  if (status === "estimated") return "D";
  return "E";
}

function formatMonths(months: number[]) {
  if (!months?.length) return null;
  return months.map((m) => `${m}月`).join("、");
}

function buildSeasonNote(p: CatalogProduct) {
  const honesty = seasonHonesty(p.verificationStatus);
  const months = formatMonths(p.seasonMonths || []);
  if (p.verificationStatus === "unknown") {
    return `季节标注：${honesty}。不展示可靠在季月份；参考月份仅作线索，不等于可售。`;
  }
  if (p.verificationStatus === "sourced") {
    return `季节参考：${months || "见来源说明"}。季节标注：${honesty}（仍待人工复核）。季节参考 ≠ 某个生产者当前有货。`;
  }
  return `季节参考（编辑估计）：${months || "待补"}。季节标注：${honesty}。非正式时令结论，上线前需人工复核。`;
}

function buildSourceNote(p: CatalogProduct) {
  const primary = p.sources?.[0];
  const bits = [
    `季节${seasonHonesty(p.verificationStatus)}`,
    primary?.title || "公开资料整理",
    primary?.publisher || "",
    p.giOrCatalogNotes || "",
  ].filter(Boolean);
  return bits.join(" · ");
}

function coverToneFor(id: string) {
  let n = 0;
  for (let i = 0; i < id.length; i++) n = (n + id.charCodeAt(i) * (i + 1)) % COVER_TONES.length;
  return COVER_TONES[n];
}

function seed(): DB {
  const now = "2026-12-07T00:00:00.000Z";
  const catalog = loadJson<{ products: CatalogProduct[]; meta: { primaryCatalogSource?: SeedSource } }>(
    "liaoning-catalog-seed.json",
  );
  const producerSeed = loadJson<{ producers: SeedProducer[] }>("liaoning-producers-seed.json");
  const catalogSource = catalog.meta?.primaryCatalogSource;

  const regions: Region[] = [
    {
      id: "cn",
      name: "中国",
      level: "country",
      parentId: null,
      intro: "全国物产知识骨架。首期以辽宁省为试点，不宣称已覆盖全国各县。",
      sourceNote: "平台结构说明",
    },
    {
      id: "ln",
      name: "辽宁省",
      level: "province",
      parentId: "cn",
      intro: "辽宁试点：宽品类物产知识库样例。条目优先取自省农产品区域公用品牌名单等公开整理，不等于全省完整名录或官方推荐。",
      sourceNote: catalogSource
        ? `${catalogSource.title}（${catalogSource.publisher || "公开来源"}）`
        : "辽宁省公开名录整理 / 试点数据",
    },
  ];

  const cityIds = new Map<string, string>();
  for (const city of Object.keys(CITY_CODE)) {
    const id = cityRegionId(city);
    cityIds.set(city, id);
    regions.push({
      id,
      name: `${city}市`,
      level: "city",
      parentId: "ln",
      intro: `${city}试点城市页。用于验证「地区 → 物产 → 生产者」路径；仅展示已整理条目，不是全市物产普查。`,
      sourceNote: "辽宁试点整理，待正式来源持续补证",
    });
  }

  const countyIds = new Map<string, string>();
  for (const p of catalog.products) {
    if (!p.county) continue;
    const key = `${p.city}::${p.county}`;
    if (countyIds.has(key)) continue;
    const id = countyRegionId(p.city, p.county);
    countyIds.set(key, id);
    regions.push({
      id,
      name: p.county,
      level: "county",
      parentId: cityIds.get(p.city)!,
      intro: `${p.city} · ${p.county}。县域页仅挂已整理物产，精确基地坐标默认不公开。`,
      sourceNote: "辽宁试点整理；县域不等于地标保护范围或在产证明",
    });
  }

  const products: Product[] = catalog.products.map((p) => {
    const aliases = [p.city, p.county].filter(Boolean) as string[];
    const summary =
      p.summary && p.summary !== "资料待补"
        ? p.summary
        : `${p.city}${p.county ? "·" + p.county : ""}特产条目（${seasonHonesty(p.verificationStatus)}）。资料待补时不编造风味或产量。`;
    const sourceLines = (p.sources || [])
      .map((s) => s.title + (s.url ? ` ${s.url}` : ""))
      .filter(Boolean)
      .join("；");
    const description = [
      p.giOrCatalogNotes || "名录/公开整理条目，不作官方认证展示。",
      sourceLines ? `主要来源：${sourceLines}` : "",
      "本档案用于发现站试点：说明物产、产区关系与季节诚实标签。平台不把「地方知名」写成官方认证，也不把季节参考写成某主体当前有货。",
    ]
      .filter(Boolean)
      .join("\n\n");

    return {
      id: p.id,
      name: p.name,
      aliases,
      category: p.category,
      summary,
      description,
      seasonNote: buildSeasonNote(p),
      sourceLevel: sourceLevelFor(p.verificationStatus),
      sourceNote: buildSourceNote(p),
      coverTone: coverToneFor(p.id),
      verificationStatus: p.verificationStatus,
    };
  });

  const productRegions: ProductRegion[] = catalog.products.map((p, idx) => {
    const countyKey = p.county ? `${p.city}::${p.county}` : null;
    const regionId = (countyKey && countyIds.get(countyKey)) || cityIds.get(p.city)!;
    const confidence = sourceLevelFor(p.verificationStatus);
    return {
      id: `pr-${idx + 1}`,
      productId: p.id,
      regionId,
      relationType: "地方特色关联",
      evidence: p.giOrCatalogNotes || "公开名录/二次整理关联；不等于当地所有生产者均生产该物产。",
      confidence,
    };
  });

  // Demo logins stay on 13800000001 / 13800000002，映射到辽宁样例生产者
  const demoProducerIds = ["demo-dd-family-strawberry", "demo-pj-rice-mill"] as const;
  const users: User[] = [];
  const producers: Producer[] = [];
  const farms: Farm[] = [];
  const producerProducts: ProducerProduct[] = [];
  const availability: Availability[] = [];
  const records: RecordItem[] = [];

  producerSeed.producers.forEach((sp, index) => {
    const isDemo1 = sp.id === demoProducerIds[0];
    const isDemo2 = sp.id === demoProducerIds[1];
    const userId = `u-${sp.id}`;
    const phone = isDemo1 ? "13800000001" : isDemo2 ? "13800000002" : `1390000${String(index + 1).padStart(4, "0")}`;
    const passwordHash = hashPassword("123456");
    const displayName = isDemo1 ? "东港莓农家庭农场（样例）" : isDemo2 ? "大洼滨海粳米加工社（样例）" : sp.name;
    users.push({
      id: userId,
      phone,
      passwordHash,
      name: isDemo1 ? "林秋实" : isDemo2 ? "陈谷雨" : sp.name.replace(/^样例·/, "").slice(0, 12),
      role: "producer",
      createdAt: now,
    });

    const linkedProduct = catalog.products.find((p) => p.id === sp.products[0]);
    const city = linkedProduct?.city || "沈阳";
    const county = linkedProduct?.county;
    const regionId =
      (county && countyIds.get(`${city}::${county}`)) || cityIds.get(city) || cityRegionId(city);
    const firstLink = (sp.externalLinks || []).find((l) => l.url);
    producers.push({
      id: sp.id,
      userId,
      displayName,
      type: sp.orgType,
      regionId,
      bio: `${sp.uiLabel}。${sp.shortStory}${sp.storySource ? `（来源说明：${sp.storySource}）` : ""}`,
      verification: "资料待核验",
      publicContact: "站内咨询",
      externalChannel: firstLink?.url || "样例外链未提供 / 待运营补授权素材",
    });

    farms.push({
      id: `f-${sp.id}`,
      producerId: sp.id,
      name: `${displayName.replace(/（样例）$/, "")}·示意基地`,
      regionId,
      locationPublic: "不公开精确位置，仅到县级",
      description: `${sp.location.text}。精确坐标默认不公开；样例主体不可作产地鉴定。`,
    });

    sp.products.forEach((productId, pIdx) => {
      producerProducts.push({
        id: `pp-${sp.id}-${pIdx + 1}`,
        producerId: sp.id,
        productId,
        role: sp.orgType === "农业企业" || productId.includes("rice") ? "加工" : "生产",
        status: "published",
      });
    });
  });

  // 两个演示账号挂自报上市与样板记录，便于工作台路径仍可走通
  availability.push(
    {
      id: "a-demo-berry",
      producerId: demoProducerIds[0],
      productId: "ln-dd-donggang-strawberry",
      status: "正在上市/接受咨询",
      note: "生产者自报（样例）：设施草莓咨询窗口演示。非平台库存，亦非实地核验。",
      updatedAt: "2026-12-01T00:00:00.000Z",
      expiresAt: "2026-12-31T00:00:00.000Z",
    },
    {
      id: "a-demo-rice",
      producerId: demoProducerIds[1],
      productId: "ln-pj-rice",
      status: "有货（自报）",
      note: "生产者自报（样例）：新米咨询演示。仓储可售窗 ≠ 田间开割日；非平台库存。",
      updatedAt: "2026-11-20T00:00:00.000Z",
      expiresAt: "2027-02-01T00:00:00.000Z",
    },
  );

  records.push(
    {
      id: "r-demo-berry",
      producerId: demoProducerIds[0],
      farmId: `f-${demoProducerIds[0]}`,
      productId: "ln-dd-donggang-strawberry",
      stage: "采收",
      eventTime: "2026-11-18",
      publishedAt: now,
      description: "演示记录：设施草莓分批采摘。此为样板内容，不是实地核验。",
      photoUrl: null,
      reviewStatus: "published",
    },
    {
      id: "r-demo-rice",
      producerId: demoProducerIds[1],
      farmId: `f-${demoProducerIds[1]}`,
      productId: "ln-pj-rice",
      stage: "加工",
      eventTime: "2026-10-28",
      publishedAt: now,
      description: "演示记录：新米碾制包装。样板内容，不引用真实销量。",
      photoUrl: null,
      reviewStatus: "published",
    },
  );

  return {
    users,
    regions,
    products,
    productRegions,
    producers,
    farms,
    producerProducts,
    availability,
    records,
    inquiries: [],
    follows: [],
    favorites: [],
  };
}

function needsLiaoningReseed(db: DB) {
  const hasLn = db.products?.some((p) => String(p.id).startsWith("ln-"));
  const stillDemoOnly = db.products?.some((p) => p.id === "apple-yantai" || p.id === "tieguanyin");
  return !hasLn || !!stillDemoOnly;
}

function ensure() {
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
  if (!existsSync(dbFile)) {
    writeFileSync(dbFile, JSON.stringify(seed(), null, 2), "utf-8");
    return;
  }
  try {
    const existing = JSON.parse(readFileSync(dbFile, "utf-8")) as DB;
    if (needsLiaoningReseed(existing)) {
      writeFileSync(dbFile, JSON.stringify(seed(), null, 2), "utf-8");
    }
  } catch {
    writeFileSync(dbFile, JSON.stringify(seed(), null, 2), "utf-8");
  }
}

export function readDb(): DB {
  ensure();
  return JSON.parse(readFileSync(dbFile, "utf-8")) as DB;
}

export function writeDb(db: DB) {
  ensure();
  writeFileSync(dbFile, JSON.stringify(db, null, 2), "utf-8");
}

export function id(prefix: string) {
  return `${prefix}-${createHash("sha1").update(randomBytes(8)).digest("hex").slice(0, 10)}`;
}

export function hashNewPassword(password: string) {
  return hashPassword(password);
}

export function publicUser(user: User) {
  return { id: user.id, phone: user.phone, name: user.name, role: user.role };
}

export function honestyLabel(status?: SeasonVerification) {
  if (!status) return null;
  return seasonHonesty(status);
}

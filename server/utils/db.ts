import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type SourceLevel = "A" | "B" | "C" | "D" | "E";
export type ReviewStatus = "draft" | "pending" | "published" | "rejected";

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

function seed(): DB {
  const now = "2026-12-07T00:00:00.000Z";
  const farmer1 = hashPassword("123456");
  const farmer2 = hashPassword("123456");
  return {
    users: [
      {
        id: "u-p1",
        phone: "13800000001",
        passwordHash: farmer1,
        name: "林秋实",
        role: "producer",
        createdAt: now,
      },
      {
        id: "u-p2",
        phone: "13800000002",
        passwordHash: farmer2,
        name: "陈谷雨",
        role: "producer",
        createdAt: now,
      },
    ],
    regions: [
      {
        id: "cn",
        name: "中国",
        level: "country",
        parentId: null,
        intro: "全国物产知识骨架。首期只做样板区域，不宣称已覆盖全国各县。",
        sourceNote: "平台结构说明",
      },
      {
        id: "sd",
        name: "山东省",
        level: "province",
        parentId: "cn",
        intro: "样板省份之一。本页仅展示已整理条目，不是全省物产名录。",
        sourceNote: "平台样板整理，待正式来源补证",
      },
      {
        id: "yt",
        name: "烟台市",
        level: "city",
        parentId: "sd",
        intro: "试点城市。用于验证「地区 → 物产 → 生产者」路径，不代表官方推荐。",
        sourceNote: "平台样板整理，待正式来源补证",
      },
      {
        id: "fj",
        name: "福建省",
        level: "province",
        parentId: "cn",
        intro: "样板省份之一。茶叶条目仅为验证分类与季节参考。",
        sourceNote: "平台样板整理，待正式来源补证",
      },
      {
        id: "ax",
        name: "泉州市安溪县",
        level: "county",
        parentId: "fj",
        intro: "试点县域。展示茶产地页面结构，精确基地坐标默认不公开。",
        sourceNote: "平台样板整理，待正式来源补证",
      },
    ],
    products: [
      {
        id: "apple-yantai",
        name: "烟台苹果",
        aliases: ["栖霞苹果", "红富士（地方俗称需核验）"],
        category: "果品",
        summary: "北方温带水果样板条目。用于验证物产档案，而非品质排名。",
        description:
          "本档案是平台样板：说明物产、产区关系、季节参考如何展示。公开资料中烟台是中国重要苹果产区之一，但本平台不把「地方知名」写成官方认证，也不把季节参考写成某果园当前有货。",
        seasonNote: "部分产区通常在秋季采收、秋冬上市（季节参考，存在品种与年份差异）。",
        sourceLevel: "C",
        sourceNote: "地方特色资料整理 / 样板数据，非正式名录摘录",
        coverTone: "linear-gradient(135deg,#c45c48,#e8c48a)",
      },
      {
        id: "tieguanyin",
        name: "安溪铁观音",
        aliases: ["铁观音"],
        category: "茶叶",
        summary: "乌龙茶样板条目。名称与地理标志制度需在后续用官方记录单独建表，此处不作认证展示。",
        description:
          "本档案用于验证茶类物产页：品种/地方称谓、产区关系、生产记录和咨询入口分开。平台不将本页视为官方地理标志证书，也不保证任何茶品品质。",
        seasonNote: "春茶、秋茶为常见采制季节参考，具体以生产者更新为准。",
        sourceLevel: "C",
        sourceNote: "地方特色资料整理 / 样板数据，非正式名录摘录",
        coverTone: "linear-gradient(135deg,#35543b,#c5b48a)",
      },
    ],
    productRegions: [
      {
        id: "pr1",
        productId: "apple-yantai",
        regionId: "yt",
        relationType: "主要产区",
        evidence: "样板关系：用于演示「主要产区」标签，上线前需替换为可追溯来源摘录。",
        confidence: "C",
      },
      {
        id: "pr2",
        productId: "tieguanyin",
        regionId: "ax",
        relationType: "地方特色关联",
        evidence: "样板关系：用于演示县域与茶类关联，不自动推导当地所有生产者都生产该茶。",
        confidence: "C",
      },
    ],
    producers: [
      {
        id: "p1",
        userId: "u-p1",
        displayName: "秋实果园",
        type: "家庭农场",
        regionId: "yt",
        bio: "演示主体。种植苹果，记录疏果、套袋与采收过程。资料为生产者自述，平台未做现场核验。",
        verification: "资料待核验",
        publicContact: "站内咨询",
        externalChannel: "微信（演示，未填写真实号码）",
      },
      {
        id: "p2",
        userId: "u-p2",
        displayName: "谷雨茶垄",
        type: "个人生产者",
        regionId: "ax",
        bio: "演示主体。记录采茶与晒青。不代表安溪全部茶农，也不构成质量背书。",
        verification: "资料待核验",
        publicContact: "站内咨询",
        externalChannel: "暂未公开",
      },
    ],
    farms: [
      {
        id: "f1",
        producerId: "p1",
        name: "南山果园",
        regionId: "yt",
        locationPublic: "不公开精确位置，仅到县级",
        description: "演示基地。精确坐标默认不公开。",
      },
      {
        id: "f2",
        producerId: "p2",
        name: "西坡茶园",
        regionId: "ax",
        locationPublic: "不公开精确位置，仅到县级",
        description: "演示基地。精确坐标默认不公开。",
      },
    ],
    producerProducts: [
      {
        id: "pp1",
        producerId: "p1",
        productId: "apple-yantai",
        role: "生产",
        status: "published",
      },
      {
        id: "pp2",
        producerId: "p2",
        productId: "tieguanyin",
        role: "生产",
        status: "published",
      },
    ],
    availability: [
      {
        id: "a1",
        producerId: "p1",
        productId: "apple-yantai",
        status: "本季结束",
        note: "生产者自报：2026 年鲜果季已结束，可咨询明年预计。",
        updatedAt: "2026-11-20T00:00:00.000Z",
        expiresAt: "2027-01-01T00:00:00.000Z",
      },
      {
        id: "a2",
        producerId: "p2",
        productId: "tieguanyin",
        status: "正在上市/接受咨询",
        note: "生产者自报：秋茶已制完，接受规格咨询。非平台库存。",
        updatedAt: "2026-12-01T00:00:00.000Z",
        expiresAt: "2026-12-21T00:00:00.000Z",
      },
    ],
    records: [
      {
        id: "r1",
        producerId: "p1",
        farmId: "f1",
        productId: "apple-yantai",
        stage: "采收",
        eventTime: "2026-10-12",
        publishedAt: now,
        description: "演示记录：红富士开始分批采收。此为样板内容，不是实地核验。",
        photoUrl: null,
        reviewStatus: "published",
      },
      {
        id: "r2",
        producerId: "p2",
        farmId: "f2",
        productId: "tieguanyin",
        stage: "采收",
        eventTime: "2026-10-08",
        publishedAt: now,
        description: "演示记录：秋茶采青。天气与具体工艺以生产者自述为准。",
        photoUrl: null,
        reviewStatus: "published",
      },
    ],
    inquiries: [],
    follows: [],
    favorites: [],
  };
}

function ensure() {
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
  if (!existsSync(dbFile)) writeFileSync(dbFile, JSON.stringify(seed(), null, 2), "utf-8");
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

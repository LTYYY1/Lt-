import { readDb } from "./db";

export function enrich() {
  const db = readDb();
  const region = (id: string) => db.regions.find((r) => r.id === id);
  const product = (id: string) => db.products.find((p) => p.id === id);
  const producer = (id: string) => db.producers.find((p) => p.id === id);
  return { db, region, product, producer };
}

export function productCard(productId: string) {
  const { db, region } = enrich();
  const p = db.products.find((x) => x.id === productId);
  if (!p) return null;
  const rels = db.productRegions.filter((r) => r.productId === p.id);
  return {
    ...p,
    regions: rels.map((r) => ({
      ...r,
      region: region(r.regionId),
    })),
    producerCount: db.producerProducts.filter((x) => x.productId === p.id && x.status === "published").length,
  };
}

export function producerView(producerId: string) {
  const { db, region, product } = enrich();
  const p = db.producers.find((x) => x.id === producerId);
  if (!p) return null;
  const products = db.producerProducts
    .filter((x) => x.producerId === p.id)
    .map((x) => ({ ...x, product: product(x.productId) }));
  const farms = db.farms.filter((f) => f.producerId === p.id).map((f) => ({ ...f, region: region(f.regionId) }));
  const records = db.records
    .filter((r) => r.producerId === p.id && r.reviewStatus === "published")
    .sort((a, b) => b.eventTime.localeCompare(a.eventTime))
    .map((r) => ({ ...r, product: product(r.productId) }));
  const availability = db.availability
    .filter((a) => a.producerId === p.id)
    .map((a) => ({ ...a, product: product(a.productId), expired: new Date(a.expiresAt) < new Date() }));
  return {
    ...p,
    region: region(p.regionId),
    products,
    farms,
    records,
    availability,
  };
}

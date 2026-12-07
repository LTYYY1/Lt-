import { productCard, producerView } from "../../utils/view";
import { readDb } from "../../utils/db";

export default defineEventHandler((event) => {
  const id = getRouterParam(event, "id")!;
  const db = readDb();
  const region = db.regions.find((r) => r.id === id);
  if (!region) throw createError({ statusCode: 404, statusMessage: "地区不存在" });
  const rels = db.productRegions.filter((r) => r.regionId === id);
  const products = rels.map((r) => ({ ...r, product: productCard(r.productId) }));
  const producers = db.producers.filter((p) => p.regionId === id).map((p) => producerView(p.id));
  const children = db.regions.filter((r) => r.parentId === id);
  return { region, products, producers, children, parent: db.regions.find((r) => r.id === region.parentId) };
});

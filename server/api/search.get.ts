import { productCard, producerView } from "../utils/view";
import { readDb } from "../utils/db";

export default defineEventHandler((event) => {
  const q = String(getQuery(event).q || "").trim();
  const db = readDb();
  if (!q) return { q, products: [], regions: [], producers: [] };
  const hit = (text: string) => text.includes(q);
  return {
    q,
    products: db.products
      .filter(
        (p) =>
          hit(p.name) ||
          p.aliases.some(hit) ||
          hit(p.category) ||
          hit(p.summary) ||
          hit(p.description) ||
          hit(p.seasonNote),
      )
      .map((p) => productCard(p.id)),
    regions: db.regions.filter((r) => hit(r.name) || hit(r.intro)),
    producers: db.producers.filter((p) => hit(p.displayName) || hit(p.bio)).map((p) => producerView(p.id)),
  };
});

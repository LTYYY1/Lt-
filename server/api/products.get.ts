import { productCard } from "../utils/view";
import { readDb } from "../utils/db";

export default defineEventHandler(() => {
  return readDb().products.map((p) => productCard(p.id));
});

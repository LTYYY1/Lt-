import { producerView } from "../utils/view";
import { readDb } from "../utils/db";

export default defineEventHandler(() => {
  return readDb().producers.map((p) => producerView(p.id));
});

import { id, readDb, writeDb } from "../utils/db";
import { requireUser } from "../utils/session";

export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const body = await readBody<{ targetType: "product" | "region" | "topic"; targetId: string }>(event);
  const db = readDb();
  const exists = db.favorites.find(
    (f) => f.userId === user.id && f.targetType === body.targetType && f.targetId === body.targetId,
  );
  if (exists) {
    db.favorites = db.favorites.filter((f) => f.id !== exists.id);
    writeDb(db);
    return { saved: false };
  }
  db.favorites.push({
    id: id("fa"),
    userId: user.id,
    targetType: body.targetType,
    targetId: body.targetId,
  });
  writeDb(db);
  return { saved: true };
});

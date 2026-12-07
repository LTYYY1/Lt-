import { id, readDb, writeDb } from "../utils/db";
import { requireUser } from "../utils/session";

export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const body = await readBody<{ targetType: "producer" | "product" | "region"; targetId: string }>(event);
  const db = readDb();
  const exists = db.follows.find(
    (f) => f.userId === user.id && f.targetType === body.targetType && f.targetId === body.targetId,
  );
  if (exists) {
    db.follows = db.follows.filter((f) => f.id !== exists.id);
    writeDb(db);
    return { following: false };
  }
  db.follows.push({
    id: id("fo"),
    userId: user.id,
    targetType: body.targetType,
    targetId: body.targetId,
  });
  writeDb(db);
  return { following: true };
});

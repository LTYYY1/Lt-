import { publicUser, readDb, verifyPassword } from "../../utils/db";
import { setUserSession } from "../../utils/session";

export default defineEventHandler(async (event) => {
  const body = await readBody<{ phone?: string; password?: string }>(event);
  const db = readDb();
  const user = db.users.find((u) => u.phone === body.phone);
  if (!user || !verifyPassword(body.password || "", user.passwordHash)) {
    throw createError({ statusCode: 400, statusMessage: "手机号或密码不正确" });
  }
  setUserSession(event, user.id);
  return { user: publicUser(user) };
});

import { hashNewPassword, id, publicUser, readDb, writeDb } from "../../utils/db";
import { setUserSession } from "../../utils/session";

export default defineEventHandler(async (event) => {
  const body = await readBody<{ phone?: string; password?: string; name?: string; role?: string }>(event);
  const phone = (body.phone || "").trim();
  const password = body.password || "";
  const name = (body.name || "").trim();
  const role = body.role === "producer" ? "producer" : "consumer";
  if (!/^1\d{10}$/.test(phone)) throw createError({ statusCode: 400, statusMessage: "请填写11位手机号" });
  if (password.length < 6) throw createError({ statusCode: 400, statusMessage: "密码至少6位" });
  if (!name) throw createError({ statusCode: 400, statusMessage: "请填写称呼" });
  const db = readDb();
  if (db.users.some((u) => u.phone === phone)) {
    throw createError({ statusCode: 400, statusMessage: "该手机号已注册" });
  }
  const user = {
    id: id("u"),
    phone,
    passwordHash: hashNewPassword(password),
    name,
    role,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  if (role === "producer") {
    db.producers.push({
      id: id("p"),
      userId: user.id,
      displayName: name,
      type: "个人生产者",
      regionId: "yt",
      bio: "新入驻，资料待完善。以下内容为生产者自述。",
      verification: "资料待核验",
      publicContact: "站内咨询",
      externalChannel: "暂未公开",
    });
  }
  writeDb(db);
  setUserSession(event, user.id);
  return { user: publicUser(user) };
});

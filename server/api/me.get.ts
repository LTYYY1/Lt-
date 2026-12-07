import { publicUser } from "../utils/db";
import { getUser } from "../utils/session";

export default defineEventHandler((event) => {
  const user = getUser(event);
  return { user: user ? publicUser(user) : null };
});

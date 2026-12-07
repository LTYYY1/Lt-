import { producerView } from "../../utils/view";

export default defineEventHandler((event) => {
  const view = producerView(getRouterParam(event, "id")!);
  if (!view) throw createError({ statusCode: 404, statusMessage: "生产者不存在" });
  return view;
});

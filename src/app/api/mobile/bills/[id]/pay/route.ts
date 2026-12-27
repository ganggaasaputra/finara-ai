import { settleBill } from "@/lib/finance/bills";
import { mobileRoute, readBody, replyResult } from "@/lib/mobile-api";

// Tandai tagihan bulan ini lunas, dan catat pengeluarannya. Tidak ada uang yang dikirim.
//   POST /api/mobile/bills/<id>/pay  { sourceId, method }

export const POST = mobileRoute(async ({ user, request, id, t }) => {
  const { sourceId, method } = await readBody(request);
  return replyResult(await settleBill(user.id, id, sourceId, method, t), t);
});

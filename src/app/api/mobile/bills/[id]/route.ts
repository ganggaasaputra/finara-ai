import { removeBill } from "@/lib/finance/bills";
import { mobileRoute, replyResult } from "@/lib/mobile-api";

// Hapus tagihan. Pembayaran yang sudah dicatat tetap ada.
//   DELETE /api/mobile/bills/<id>

export const DELETE = mobileRoute(async ({ user, id, t }) => replyResult(await removeBill(user.id, id, t), t));

import { removeSaving } from "@/lib/finance/savings";
import { mobileRoute, replyResult } from "@/lib/mobile-api";

// Hapus catatan setoran atau penarikan.
//   DELETE /api/mobile/savings/<id>

export const DELETE = mobileRoute(async ({ user, id, t }) => replyResult(await removeSaving(user.id, id, t), t));

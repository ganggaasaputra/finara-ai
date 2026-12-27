import { removeCategory } from "@/lib/finance/categories";
import { mobileRoute, replyResult } from "@/lib/mobile-api";

// Hapus kategori kustom. Transaksinya tetap ada tanpa kategori.
//   DELETE /api/mobile/categories/<id>

export const DELETE = mobileRoute(async ({ user, id, t }) => replyResult(await removeCategory(user.id, id, t), t));

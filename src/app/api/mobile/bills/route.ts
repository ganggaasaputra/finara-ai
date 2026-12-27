import { createBill } from "@/lib/finance/bills";
import { mobileRoute, readBody, replyResult } from "@/lib/mobile-api";

// Tambah tagihan rutin atau cicilan. Daftarnya ada di /api/mobile/transactions?jenis=tagihan.
//   POST /api/mobile/bills  { name, amount, dueDay, totalMonths?, paidCount? }

export const POST = mobileRoute(async ({ user, request, t }) => replyResult(await createBill(user.id, await readBody(request), t), t));

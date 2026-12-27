import { recordSaving } from "@/lib/finance/savings";
import { mobileRoute, readBody, replyResult } from "@/lib/mobile-api";

// Setor atau tarik tabungan. Daftarnya ada di /api/mobile/transactions?jenis=tabungan.
//   POST /api/mobile/savings  { kind: "deposit" | "withdraw", amount, note? }

export const POST = mobileRoute(async ({ user, request, t }) => replyResult(await recordSaving(user.id, await readBody(request), t), t));

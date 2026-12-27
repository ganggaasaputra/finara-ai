import { stopBudget, storeBudget } from "@/lib/finance/budgets";
import { mobileRoute, readBody, replyResult } from "@/lib/mobile-api";

// Pasang, ubah, atau hentikan budget sebuah kategori mulai bulan ini.
//   PUT    /api/mobile/budgets/<id kategori>  { "limit": 500000 }
//   DELETE /api/mobile/budgets/<id kategori>

export const PUT = mobileRoute(async ({ user, request, id, t }) => replyResult(await storeBudget(user.id, id, (await readBody(request)).limit, t), t));

export const DELETE = mobileRoute(async ({ user, id, t }) => replyResult(await stopBudget(user.id, id, t), t));

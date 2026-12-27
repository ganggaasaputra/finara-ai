import { currentDate } from "@/lib/dates";
import { categoryEmoji } from "@/lib/finance/category-style";
import { HISTORY_LIMIT, historyData, historyQuery } from "@/lib/finance/history";
import { createTransaction } from "@/lib/finance/record";
import { mobileRoute, readBody, reply, replyResult } from "@/lib/mobile-api";

// Riwayat transaksi, dan mencatat manual.
//   GET  /api/mobile/transactions?jenis=semua|keluar|masuk|tagihan|tabungan&q=kopi
//   POST /api/mobile/transactions  { type, amount, date, note?, categoryId?, sourceId?, method? }

export const GET = mobileRoute(async ({ user, db, t, query }) => {
  const history = await historyData(db, user.id, historyQuery(query.get("jenis"), query.get("q")), t);
  return reply({
    today: currentDate(),
    limit: HISTORY_LIMIT,
    ...history,
    transactions: history.transactions.map((tx) => ({ ...tx, category: t(tx.category), emoji: categoryEmoji(tx.category, tx.emoji) })),
  });
});

export const POST = mobileRoute(async ({ user, request, t }) => replyResult(await createTransaction(user.id, await readBody(request), t), t));

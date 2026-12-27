import { changeTransactionFund, removeTransaction } from "@/lib/finance/record";
import { mobileRoute, readBody, reply, replyResult } from "@/lib/mobile-api";

// Ganti sumber dana sebuah catatan, atau hapus catatannya.
//   PATCH  /api/mobile/transactions/<id>  { sourceId, method }
//   DELETE /api/mobile/transactions/<id>

export const PATCH = mobileRoute(async ({ user, request, id, t }) => {
  const { sourceId, method } = await readBody(request);
  return replyResult((await changeTransactionFund(user.id, { id, sourceId, method })) ? {} : null, t);
});

export const DELETE = mobileRoute(async ({ user, id }) => {
  // Yang sudah terhapus dari tempat lain hasil akhirnya sama, jadi tidak dianggap gagal.
  await removeTransaction(user.id, id);
  return reply({});
});

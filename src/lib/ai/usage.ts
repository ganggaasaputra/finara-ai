import type { Db } from "@/lib/db";

/**
 * Batas pemakaian AI per pengguna dalam 24 jam, supaya kuota Gemini tidak cepat habis. Tiap pemakaian tercatat
 * sebagai baris chatMessage dengan role ini. Catat dengan kalimat dan scan struk berbagi jatah "quickadd".
 */
export const AI_DAILY_LIMIT = { user: 30, quickadd: 50, suggest: 60, translate: 20 } as const;

/**
 * Ambil satu jatah AI; null bila sudah habis. Pemakaiannya ditulis dulu, baru dihitung, supaya banyak permintaan
 * serentak tidak bisa melewati batas. Panggil `refund` bila AI tidak menjawab, jadi jatah pengguna tidak terpotong.
 */
export async function takeAiQuota(db: Db, userId: string, role: keyof typeof AI_DAILY_LIMIT, content: string) {
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  const { id } = await db.chatMessage.create({ data: { userId, role, content }, select: { id: true } });
  const refund = async () => {
    // Dipanggil saat menangani kegagalan lain, jadi kegagalannya sendiri cukup dicatat.
    await db.chatMessage.deleteMany({ where: { id, userId } }).catch((e: unknown) => console.error("refund jatah AI gagal", e));
  };
  const used = await db.chatMessage.count({ where: { userId, role, createdAt: { gte: since } } });
  if (used <= AI_DAILY_LIMIT[role]) return { id, refund };
  await refund();
  return null;
}

import type { Db } from "@/lib/db";

/**
 * Batas pemakaian AI per pengguna dalam 24 jam, supaya kuota Gemini tidak cepat habis. Tiap pemakaian tercatat
 * sebagai baris chatMessage dengan role ini. Catat dengan kalimat dan scan struk berbagi jatah "quickadd".
 */
export const AI_DAILY_LIMIT = { user: 30, quickadd: 50, suggest: 60 } as const;

export async function aiLimitReached(db: Db, userId: string, role: keyof typeof AI_DAILY_LIMIT): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  const used = await db.chatMessage.count({ where: { userId, role, createdAt: { gte: since } } });
  return used >= AI_DAILY_LIMIT[role];
}

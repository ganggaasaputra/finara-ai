"use server";

import { revalidatePath } from "next/cache";
import { chatStart } from "@/lib/ai/chat-history";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n/server";

/**
 * Mulai percakapan baru: simpan satu baris penanda (role "reset"). Pesan sebelumnya tidak dihapus, hanya tidak
 * ditampilkan lagi dan tidak jadi konteks AI. Tidak menyimpan penanda bila belum ada pesan sejak penanda terakhir.
 */
export async function startNewChat(): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const db = getDb();
  try {
    const start = await chatStart(db, user.id);
    const hasMessages = await db.chatMessage.findFirst({
      where: { userId: user.id, role: { in: ["user", "assistant"] }, ...(start ? { createdAt: { gt: start } } : {}) },
      select: { id: true },
    });
    if (hasMessages) await db.chatMessage.create({ data: { userId: user.id, role: "reset", content: "" } });
  } catch (e) {
    console.error("startNewChat error", e);
    return { error: t("Belum bisa memulai chat baru. Coba lagi.") };
  }
  revalidatePath("/chat/room");
  return {};
}

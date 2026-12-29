import { z } from "zod";
import { getDb } from "@/lib/db";
import type { Locale } from "@/lib/i18n/config";
import type { T } from "@/lib/i18n/translate";
import { runChat } from "./chat";
import { chatHistory, chatStart, inLocale } from "./chat-history";
import { AiBusyError } from "./gemini";
import { buildToolRunner } from "./tools";
import { AI_DAILY_LIMIT, takeAiQuota } from "./usage";

const input = z.object({ message: z.string().trim().min(1).max(1000) });

/** Jawaban chat, atau kalimat kesalahan beserta kode HTTP-nya. Dipakai web dan aplikasi HP. */
type ChatAnswer = { reply: string; error?: undefined } | { error: string; status: number };

/** `phone` = bertanya dari aplikasi HP, yang fiturnya belum selengkap web. */
export async function answerChat(userId: string, body: unknown, locale: Locale, t: T, phone = false): Promise<ChatAnswer> {
  const parsed = input.safeParse(body);
  if (!parsed.success) return { error: t("Pesan tidak valid (1-1000 karakter)"), status: 400 };

  const db = getDb();
  let quota: Awaited<ReturnType<typeof takeAiQuota>> = null;
  try {
    // Pertanyaannya langsung tersimpan sebagai pemakaian jatah; dihapus lagi di bawah bila AI gagal menjawab.
    quota = await takeAiQuota(db, userId, "user", parsed.data.message);
    if (!quota) return { error: t("Batas {limit} pesan per hari tercapai.", { limit: AI_DAILY_LIMIT.user }), status: 429 };

    // Hanya pesan sejak "Chat baru" terakhir yang jadi konteks.
    const { messages } = await chatHistory(db, userId, locale);
    const answer = await runChat({
      history: messages.filter((m) => m.id !== quota?.id).slice(-20),
      message: parsed.data.message,
      runTool: buildToolRunner(db, userId),
      locale,
      t,
      phone,
    });

    const reply = await inLocale(answer, locale);
    await db.chatMessage.create({ data: { userId, role: "assistant", content: reply } });
    return { reply };
  } catch (e) {
    await quota?.refund();
    console.error("chat error", e);
    if (e instanceof AiBusyError) return { error: t("Server AI sedang penuh. Coba lagi sebentar."), status: 503 };
    return { error: t("Gagal memproses chat"), status: 500 };
  }
}

/**
 * Mulai percakapan baru: simpan satu baris penanda (role "reset"). Pesan sebelumnya tidak dihapus, hanya tidak
 * ditampilkan lagi dan tidak jadi konteks AI. Tidak menyimpan penanda bila belum ada pesan sejak penanda terakhir.
 */
export async function resetChat(userId: string, t: T): Promise<{ error?: string }> {
  const db = getDb();
  try {
    const start = await chatStart(db, userId);
    const hasMessages = await db.chatMessage.findFirst({
      where: { userId, role: { in: ["user", "assistant"] }, ...(start ? { createdAt: { gt: start } } : {}) },
      select: { id: true },
    });
    if (hasMessages) await db.chatMessage.create({ data: { userId, role: "reset", content: "" } });
    return {};
  } catch (e) {
    console.error("resetChat error", e);
    return { error: t("Belum bisa memulai chat baru. Coba lagi.") };
  }
}

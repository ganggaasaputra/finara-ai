import { NextResponse } from "next/server";
import { z } from "zod";
import { getUserOrNull } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { buildToolRunner } from "@/lib/ai/tools";
import { runChat } from "@/lib/ai/chat";
import { chatHistory, inLocale } from "@/lib/ai/chat-history";
import { AiBusyError } from "@/lib/ai/gemini";
import { AI_DAILY_LIMIT, takeAiQuota } from "@/lib/ai/usage";
import { getI18n } from "@/lib/i18n/server";

const body = z.object({ message: z.string().trim().min(1).max(1000) });

export async function POST(req: Request) {
  const { t, locale } = await getI18n();
  const user = await getUserOrNull();
  if (!user) return NextResponse.json({ error: t("Belum masuk") }, { status: 401 });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: t("Pesan tidak valid (1-1000 karakter)") }, { status: 400 });
  }

  const db = getDb();
  let quota: Awaited<ReturnType<typeof takeAiQuota>> = null;
  try {
    // Pertanyaannya langsung tersimpan sebagai pemakaian jatah; dihapus lagi di bawah bila AI gagal menjawab.
    quota = await takeAiQuota(db, user.id, "user", parsed.data.message);
    if (!quota) {
      return NextResponse.json({ error: t("Batas {limit} pesan per hari tercapai.", { limit: AI_DAILY_LIMIT.user }) }, { status: 429 });
    }

    // Hanya pesan sejak "Chat baru" terakhir yang jadi konteks.
    const { messages } = await chatHistory(db, user.id, locale);
    const answer = await runChat({
      history: messages.filter((m) => m.id !== quota?.id).slice(-20),
      message: parsed.data.message,
      runTool: buildToolRunner(db, user.id),
      locale,
      t,
    });

    const reply = await inLocale(answer, locale);
    await db.chatMessage.create({ data: { userId: user.id, role: "assistant", content: reply } });
    return NextResponse.json({ reply });
  } catch (e) {
    await quota?.refund();
    console.error("chat error", e);
    if (e instanceof AiBusyError) return NextResponse.json({ error: t("Server AI sedang penuh. Coba lagi sebentar.") }, { status: 503 });
    return NextResponse.json({ error: t("Gagal memproses chat") }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { getUserOrNull } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { buildToolRunner } from "@/lib/ai/tools";
import { chatStart, runChat } from "@/lib/ai/chat";
import { AiBusyError } from "@/lib/ai/gemini";
import { getI18n } from "@/lib/i18n/server";

const DAILY_LIMIT = 30;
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
  try {
    // Kontrol biaya: batasi pesan per user per hari.
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    const used = await db.chatMessage.count({
      where: { userId: user.id, role: "user", createdAt: { gte: since } },
    });
    if (used >= DAILY_LIMIT) {
      return NextResponse.json(
        { error: t("Batas {limit} pesan per hari tercapai.", { limit: DAILY_LIMIT }) },
        { status: 429 },
      );
    }

    // Hanya pesan sejak "Chat baru" terakhir yang jadi konteks.
    const start = await chatStart(db, user.id);
    const past = await db.chatMessage.findMany({
      where: { userId: user.id, role: { in: ["user", "assistant"] }, ...(start ? { createdAt: { gt: start } } : {}) },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    const history = past.reverse().map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    }));

    const reply = await runChat({
      history,
      message: parsed.data.message,
      runTool: buildToolRunner(db, user.id),
      locale,
      t,
    });

    // Waktu dibedakan 1 ms supaya pertanyaan selalu terurut sebelum jawabannya.
    const now = Date.now();
    await db.chatMessage.createMany({
      data: [
        { userId: user.id, role: "user", content: parsed.data.message, createdAt: new Date(now) },
        { userId: user.id, role: "assistant", content: reply, createdAt: new Date(now + 1) },
      ],
    });
    return NextResponse.json({ reply });
  } catch (e) {
    console.error("chat error", e);
    if (e instanceof AiBusyError) return NextResponse.json({ error: t("Server AI sedang penuh. Coba lagi sebentar.") }, { status: 503 });
    return NextResponse.json({ error: t("Gagal memproses chat") }, { status: 500 });
  }
}

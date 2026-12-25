import { NextResponse } from "next/server";
import { translateNext } from "@/lib/ai/chat-history";
import { getUserOrNull } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getI18n } from "@/lib/i18n/server";

/** Terjemahkan sebagian pesan chat yang masih berbahasa lain. Pesannya dipilih server, jadi permintaannya tanpa isi. */
export async function POST() {
  const { t, locale } = await getI18n();
  const user = await getUserOrNull();
  if (!user) return NextResponse.json({ error: t("Belum masuk") }, { status: 401 });

  try {
    const result = await translateNext(getDb(), user.id, locale);
    if (!result) return NextResponse.json({ error: t("Batas terjemahan chat hari ini tercapai.") }, { status: 429 });
    return NextResponse.json(result);
  } catch (e) {
    console.error("chat translate error", e);
    return NextResponse.json({ error: t("Chat lama belum bisa diterjemahkan.") }, { status: 503 });
  }
}

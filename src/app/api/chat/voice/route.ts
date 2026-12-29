import { NextResponse } from "next/server";
import { transcribeVoice } from "@/lib/ai/voice";
import { getUserOrNull } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";

// Rekaman suara menjadi teks. Teksnya dikirim lagi oleh halaman chat sebagai pesan biasa.
export async function POST(req: Request) {
  const { t, locale } = await getI18n();
  const user = await getUserOrNull();
  if (!user) return NextResponse.json({ error: t("Belum masuk") }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const result = await transcribeVoice(user.id, form?.get("voice"), locale, t);
  if (result.error !== undefined) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ text: result.text });
}

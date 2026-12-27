import { NextResponse } from "next/server";
import { answerChat } from "@/lib/ai/answer";
import { getUserOrNull } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";

export async function POST(req: Request) {
  const { t, locale } = await getI18n();
  const user = await getUserOrNull();
  if (!user) return NextResponse.json({ error: t("Belum masuk") }, { status: 401 });

  const answer = await answerChat(user.id, await req.json().catch(() => null), locale, t);
  if (answer.error !== undefined) return NextResponse.json({ error: answer.error }, { status: answer.status });
  return NextResponse.json({ reply: answer.reply });
}

import type { Metadata } from "next";
import { chatHistory } from "@/lib/ai/chat-history";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { chatIdeas } from "@/lib/finance/insight";
import { monthOverview } from "@/lib/finance/overview";
import { getI18n, getT } from "@/lib/i18n/server";
import { ChatClient } from "../chat-client";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Chat asisten") };
}

export default async function ChatRoomPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { t, locale } = await getI18n();
  const user = await requireUser();
  const { q } = await searchParams;
  const db = getDb();
  const [{ start, messages }, avatar] = await Promise.all([
    chatHistory(db, user.id, locale),
    db.avatar.findUnique({ where: { userId: user.id }, select: { image: true } }),
  ]);
  // Contoh pertanyaan hanya tampil di chat yang masih kosong.
  const ideas = messages.length > 0 ? [] : chatIdeas((await monthOverview(db, user.id)).facts, t);

  return (
    // Margin negatif menghapus ruang menu bawah, yang disembunyikan di halaman ini.
    // Layar lebar: satu panel setinggi layar (dikurangi header dan jarak tepi), pesan bergulir di dalamnya.
    <div className="mx-auto -mb-34 flex min-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col md:relative md:-mb-12 md:h-[calc(100dvh-8rem)] md:min-h-96 md:max-w-none md:overflow-hidden md:rounded-[28px] md:bg-surface md:[box-shadow:var(--shadow)]">
      {/* Pertanyaan dari Beranda hanya diisikan; pengguna yang menekan kirim. */}
      <ChatClient
        key={`${locale}|${q ?? ""}|${start?.getTime() ?? 0}`}
        initialInput={q?.slice(0, 1000) ?? ""}
        name={user.name.trim().split(/\s+/)[0]}
        avatar={avatar?.image ?? null}
        history={messages}
        ideas={ideas}
      />
    </div>
  );
}

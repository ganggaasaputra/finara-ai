import type { Metadata } from "next";
import { BackHistory } from "@/components/back";
import { FinaraBot } from "@/components/finara-bot";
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
    <div className="mx-auto -mb-28 flex min-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col gap-4 md:-mb-12 md:h-[calc(100dvh-8rem)] md:min-h-96 md:max-w-none md:gap-0 md:overflow-hidden md:rounded-[28px] md:bg-surface md:[box-shadow:var(--shadow)]">
      {/* Di HP judulnya menempel di atas saat pesan digulir. Pesan yang lewat di belakangnya memburam sampai ke tepi layar. */}
      <header className="sticky top-0 z-10 -mx-4 -mt-6 flex min-h-16 items-center justify-center px-4 max-md:before:absolute max-md:before:inset-x-0 max-md:before:top-0 max-md:before:-bottom-3 max-md:before:-z-1 max-md:before:edge-top md:static md:mx-0 md:mt-0 md:min-h-0 md:justify-start md:gap-3 md:border-b md:border-line md:bg-transparent md:px-6 md:py-4">
        {/* Kembali ke halaman asal, misalnya Beranda atau FAQ. */}
        <div className="absolute left-4 md:hidden">
          <BackHistory />
        </div>
        <FinaraBot size={40} className="hidden md:block" />
        <div className="max-md:glass-bar max-md:rounded-full max-md:px-4 max-md:py-1.5">
          <h1 className="font-display text-base font-semibold">Finara AI</h1>
          <p className="hidden text-xs text-muted md:block">
            {t("Ngobrol santai soal pengeluaran, budget, dan tabunganmu. Finara tidak memberi saran investasi.")}
          </p>
        </div>
      </header>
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

import type { Metadata } from "next";
import { BackHistory } from "@/components/back";
import { chatStart } from "@/lib/ai/chat";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { Bot, ChatClient } from "../chat-client";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Chat asisten") };
}

export default async function ChatRoomPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const t = await getT();
  const user = await requireUser();
  const { q } = await searchParams;
  const db = getDb();
  const start = await chatStart(db, user.id);
  const [past, avatar] = await Promise.all([
    db.chatMessage.findMany({
      where: { userId: user.id, role: { in: ["user", "assistant"] }, ...(start ? { createdAt: { gt: start } } : {}) },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    db.avatar.findUnique({ where: { userId: user.id }, select: { image: true } }),
  ]);

  return (
    // Margin negatif menghapus ruang menu bawah, yang disembunyikan di halaman ini.
    // Layar lebar: satu panel setinggi layar (dikurangi header dan jarak tepi), pesan bergulir di dalamnya.
    <div className="mx-auto -mb-28 flex min-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col gap-4 md:-mb-12 md:h-[calc(100dvh-8rem)] md:min-h-96 md:max-w-none md:gap-0 md:overflow-hidden md:rounded-3xl md:border md:border-line md:bg-surface">
      <header className="relative flex items-center justify-center md:justify-start md:gap-3 md:border-b md:border-line md:px-6 md:py-4">
        {/* Kembali ke halaman asal: Beranda kalau dibuka dari sana, layar pembuka kalau dari menu Tanya AI. */}
        <div className="absolute left-0 md:hidden">
          <BackHistory />
        </div>
        <span className="hidden md:block">
          <Bot />
        </span>
        <div>
          <h1 className="font-display text-lg font-semibold md:text-base">{t("Asisten")}</h1>
          <p className="hidden text-xs text-muted md:block">
            {t("Tanyakan soal pengeluaran, budget, atau cara memakai aplikasi. Asisten tidak memberi saran investasi.")}
          </p>
        </div>
      </header>
      {/* Pertanyaan dari Beranda hanya diisikan; pengguna yang menekan kirim. */}
      <ChatClient
        key={`${q ?? ""}|${start?.getTime() ?? 0}`}
        initialInput={q?.slice(0, 1000) ?? ""}
        initial={(user.name || "?").charAt(0).toUpperCase()}
        avatar={avatar?.image ?? null}
        history={past.reverse().map((m) => ({
          role: m.role === "user" ? "user" : "assistant",
          content: m.content,
          at: m.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}

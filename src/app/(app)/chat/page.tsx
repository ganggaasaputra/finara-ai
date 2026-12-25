import { BackLink } from "@/components/back";
import { FinaraBot } from "@/components/finara-bot";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { ChatIcon } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n/server";

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const t = await getT();
  const user = await requireUser();
  const { q } = await searchParams;
  // Pertanyaan dari Beranda langsung dibawa ke ruang chat.
  if (q) redirect(`/chat/room?q=${encodeURIComponent(q.slice(0, 1000))}`);

  // Layar pembuka ini hanya untuk pengguna baru, yang belum pernah chat. Yang sudah pernah langsung masuk ke chatnya.
  const db = getDb();
  const hasChatted = await db.chatMessage.findFirst({ where: { userId: user.id, role: { in: ["user", "assistant"] } }, select: { id: true } });
  if (hasChatted) redirect("/chat/room");

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8.5rem)] w-full max-w-md flex-col items-center text-center md:min-h-[calc(100dvh-9.5rem)] md:justify-center">
      <header className="relative flex w-full items-center justify-center">
        <BackLink href="/dashboard" className="absolute left-0 md:hidden" />
        <h1 className="font-display text-lg font-semibold md:sr-only">Finara AI</h1>
      </header>

      <FinaraBot size={200} priority className="mt-10" />
      <h2 className="mt-6 font-display text-2xl font-semibold">{t("Asisten Finara AI")}</h2>
      <p className="mt-2 max-w-xs text-sm text-muted">
        {t("Ngobrol santai soal pengeluaran, budget, dan tabunganmu. Finara tidak memberi saran investasi.")}
      </p>

      <div className="mt-auto flex w-full flex-col gap-3 pt-8 md:mt-0 md:w-64">
        <Link href="/chat/room" className="btn btn-primary">
          <ChatIcon width={20} height={20} />
          {t("Mulai chat")}
        </Link>
      </div>
    </div>
  );
}

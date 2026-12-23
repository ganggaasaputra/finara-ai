import Link from "@/components/link";
import { redirect } from "next/navigation";
import { ChatIcon, ChevronIcon } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n/server";

/** Ilustrasi garis buatan sendiri: ponsel dengan gelembung percakapan. */
function AssistantArt() {
  return (
    <svg
      viewBox="0 0 280 220"
      className="h-auto w-full max-w-64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="92" y="20" width="100" height="176" rx="18" fill="var(--paper)" />
      <path d="M128 34h28" />
      <circle cx="142" cy="100" r="28" />
      <circle cx="133" cy="96" r="3" fill="currentColor" />
      <circle cx="151" cy="96" r="3" fill="currentColor" />
      <path d="M132 110c6 6 14 6 20 0M142 72V60" />
      <circle cx="142" cy="56" r="4" fill="var(--secondary)" stroke="none" />
      <path d="M32 70h54v34H56l-14 12v-12H32z" fill="var(--paper)" />
      <path d="M44 82h30M44 92h18" stroke="var(--accent)" />
      <path d="M198 124h52v34h-10v12l-14-12h-28z" fill="var(--accent)" stroke="none" />
      <path d="M210 136h28M210 146h18" stroke="#fff" />
      <path d="M58 206c48 8 122 8 168-2" stroke="var(--accent)" strokeWidth="4" />
      <path d="M232 52l8-8M234 68h11M46 148l-10 6" stroke="var(--secondary)" strokeWidth="4" />
    </svg>
  );
}

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const t = await getT();
  const user = await requireUser();
  const { q } = await searchParams;
  // Pertanyaan dari Beranda langsung dibawa ke ruang chat.
  if (q) redirect(`/chat/room?q=${encodeURIComponent(q.slice(0, 1000))}`);

  // Layar pembuka ini hanya untuk pengguna baru, yang belum pernah chat. Yang sudah pernah langsung masuk ke chatnya.
  const db = getDb();
  let hasChatted = false;
  hasChatted = (await db.chatMessage.findFirst({ where: { userId: user.id, role: { in: ["user", "assistant"] } }, select: { id: true } })) !== null;
  if (hasChatted) redirect("/chat/room");

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8.5rem)] w-full max-w-md flex-col items-center text-center md:min-h-[calc(100dvh-9.5rem)] md:justify-center">
      <header className="relative flex w-full items-center justify-center">
        <Link href="/dashboard" aria-label={t("Kembali")} className="absolute left-0 -ml-2 grid h-10 w-10 place-items-center rounded-full md:hidden">
          <ChevronIcon width={22} height={22} className="rotate-180" />
        </Link>
        <h1 className="font-display text-lg font-semibold md:sr-only">{t("Asisten")}</h1>
      </header>

      <div className="mt-8">
        <AssistantArt />
      </div>
      <h2 className="mt-6 font-display text-2xl font-semibold">{t("Asisten Finara AI")}</h2>
      <p className="mt-2 max-w-xs text-sm text-muted">
        {t("Tanyakan soal pengeluaran, budget, atau cara memakai aplikasi. Asisten tidak memberi saran investasi.")}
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

import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { BRAND_LABEL, type Brand } from "@/lib/card";
import { getDb } from "@/lib/db";
import { PayFlow, type Recent } from "./pay-flow";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Catat pembayaran") };
}

export default async function PayPage() {
  const user = await requireUser();
  const db = getDb();
  const [rows, cards, categories] = await Promise.all([
    db.transaction.findMany({
      where: { userId: user.id, source: "payment" },
      orderBy: { occurredAt: "desc" },
      take: 30,
      select: { note: true, amount: true },
    }),
    db.card.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    db.category.findMany({ where: { userId: user.id, kind: "EXPENSE" }, orderBy: { name: "asc" } }),
  ]);

  // Penerima terakhir, tanpa nama ganda.
  const recents = new Map<string, Recent>();
  for (const row of rows) {
    const name = row.note.split(" · ")[0].trim();
    if (name && !recents.has(name.toLowerCase())) recents.set(name.toLowerCase(), { name, amount: row.amount });
  }

  return (
    // Margin negatif menghapus ruang menu bawah, yang disembunyikan di halaman ini.
    <div className="mx-auto -mb-28 flex min-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col pb-6 md:-mb-12 md:min-h-[calc(100dvh-6rem)]">
      <PayFlow
        recents={[...recents.values()].slice(0, 5)}
        cards={cards.map((c) => ({ id: c.id, label: `${BRAND_LABEL[c.brand as Brand] ?? "Kartu"} •••• ${c.last4}` }))}
        categories={categories.map(({ id, name }) => ({ id, name }))}
      />
    </div>
  );
}

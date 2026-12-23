"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { BRAND_LABEL, type Brand } from "@/lib/card";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n/server";

// Hanya mencatat pengeluaran. Tidak ada uang yang dipindahkan.
const input = z.object({
  recipient: z.string().trim().min(2).max(60),
  amount: z.number().int().positive().max(1_000_000_000),
  categoryId: z.string().uuid(),
  cardId: z.string().uuid().nullable(),
});

export type PaymentResult = { ok: true; reference: string; at: string } | { ok: false; error: string };

export async function recordPayment(values: z.input<typeof input>): Promise<PaymentResult> {
  const t = await getT();
  const user = await requireUser();
  const parsed = input.safeParse(values);
  if (!parsed.success) return { ok: false, error: t("Data pembayaran belum lengkap atau tidak valid.") };
  const { recipient, amount, categoryId, cardId } = parsed.data;

  const db = getDb();
  try {
    const [account, category, card] = await Promise.all([
      db.account.findFirst({ where: { userId: user.id } }),
      db.category.findFirst({ where: { id: categoryId, userId: user.id, kind: "EXPENSE" } }),
      cardId ? db.card.findFirst({ where: { id: cardId, userId: user.id } }) : null,
    ]);
    if (!account || !category || (cardId && !card)) {
      return { ok: false, error: t("Kategori atau kartu tidak ditemukan. Muat ulang halaman.") };
    }

    const paidWith = card ? `${BRAND_LABEL[card.brand as Brand] ?? "Kartu"} ${card.last4}` : "Tunai";
    const row = await db.transaction.create({
      data: {
        userId: user.id,
        accountId: account.id,
        categoryId: category.id,
        type: "EXPENSE",
        amount,
        // Nama penerima selalu di depan " · " supaya bisa ditampilkan sebagai penerima terakhir.
        note: `${recipient.replaceAll("·", " ")} · ${paidWith}`,
        occurredAt: new Date(),
        source: "payment",
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/transactions");
    revalidatePath("/spending");
    revalidatePath("/pay");
    return { ok: true, reference: row.id.slice(0, 8).toUpperCase(), at: row.occurredAt.toISOString() };
  } catch (e) {
    console.error("recordPayment error", e);
    return { ok: false, error: t("Gagal menyimpan. Coba lagi.") };
  }
}

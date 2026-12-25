"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { currentMonth, formatRupiah } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";

const MAX_LIMIT = 1_000_000_000;

const categoryId = z.string().uuid();
const input = z.object({
  categoryId,
  limit: z.coerce.number().int().positive().max(MAX_LIMIT),
});

/** Tetapkan (atau ubah) budget sebuah kategori pengeluaran mulai bulan berjalan. Kembalian kosong berarti tersimpan. */
export async function setBudget(formData: FormData): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const parsed = input.safeParse({
    categoryId: formData.get("categoryId"),
    limit: formData.get("limit"),
  });
  if (!parsed.success) return { error: t("Jumlah harus antara Rp1 dan {max}.", { max: formatRupiah(MAX_LIMIT) }) };

  return saveLimit(user.id, parsed.data.categoryId, parsed.data.limit, t);
}

/** Hentikan budget sebuah kategori mulai bulan berjalan. Bulan-bulan sebelumnya tetap punya budgetnya. */
export async function deleteBudget(formData: FormData): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const id = categoryId.safeParse(formData.get("categoryId"));
  if (!id.success) return { error: t("Kategori tidak ditemukan. Muat ulang halaman.") };
  // Ditulis sebagai 0, bukan dihapus barisnya: tanpa itu, budget bulan lalu akan berlanjut lagi.
  return saveLimit(user.id, id.data, 0, t);
}

async function saveLimit(userId: string, category: string, limit: number, t: T): Promise<{ error?: string }> {
  const db = getDb();
  try {
    // Pastikan kategori milik user ini dan berjenis pengeluaran.
    const cat = await db.category.findFirst({ where: { id: category, userId, kind: "EXPENSE" }, select: { id: true } });
    if (!cat) return { error: t("Kategori tidak ditemukan. Muat ulang halaman.") };

    const month = currentMonth();
    await db.budget.upsert({
      where: { userId_categoryId_month: { userId, categoryId: cat.id, month } },
      update: { limit },
      create: { userId, categoryId: cat.id, month, limit },
    });
  } catch (e) {
    console.error("saveLimit error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
  revalidatePath("/dashboard");
  revalidatePath("/spending");
  return {};
}

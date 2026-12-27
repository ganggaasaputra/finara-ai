import { currentMonth, formatRupiah } from "@/lib/dates";
import { getDb } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { amountInput, isUuid, MAX_AMOUNT, type EntryResult } from "./entry";

/** Tetapkan (atau ubah) budget sebuah kategori pengeluaran mulai bulan berjalan. Kembalian kosong berarti tersimpan. */
export async function storeBudget(userId: string, categoryId: unknown, limitInput: unknown, t: T): Promise<EntryResult> {
  const limit = amountInput.safeParse(limitInput);
  if (!limit.success || !isUuid(categoryId)) return { error: t("Jumlah harus antara Rp1 dan {max}.", { max: formatRupiah(MAX_AMOUNT) }) };
  return saveLimit(userId, categoryId, limit.data, t);
}

/** Hentikan budget sebuah kategori mulai bulan berjalan. Bulan-bulan sebelumnya tetap punya budgetnya. */
export async function stopBudget(userId: string, categoryId: unknown, t: T): Promise<EntryResult> {
  if (!isUuid(categoryId)) return { error: t("Kategori tidak ditemukan. Tutup halaman ini, lalu buka lagi.") };
  // Ditulis sebagai 0, bukan dihapus barisnya: tanpa itu, budget bulan lalu akan berlanjut lagi.
  return saveLimit(userId, categoryId, 0, t);
}

async function saveLimit(userId: string, category: string, limit: number, t: T): Promise<EntryResult> {
  const db = getDb();
  try {
    // Pastikan kategori milik user ini dan berjenis pengeluaran.
    const cat = await db.category.findFirst({ where: { id: category, userId, kind: "EXPENSE" }, select: { id: true } });
    if (!cat) return { error: t("Kategori tidak ditemukan. Tutup halaman ini, lalu buka lagi.") };

    const month = currentMonth();
    await db.budget.upsert({
      where: { userId_categoryId_month: { userId, categoryId: cat.id, month } },
      update: { limit },
      create: { userId, categoryId: cat.id, month, limit },
    });
    return {};
  } catch (e) {
    console.error("saveLimit error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}
